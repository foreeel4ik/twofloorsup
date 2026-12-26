import Phaser from 'phaser';
import type { TiledCompatibleMap } from '../game/data/maps/phase01Maps';

export type AnyTilemapLayer = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;

export interface BuiltTilemap {
  map: Phaser.Tilemaps.Tilemap;
  groundLayer: AnyTilemapLayer;
  wallsLayer: AnyTilemapLayer;
  decorLayer: AnyTilemapLayer;
  overlayLayer: AnyTilemapLayer;
  lights: Phaser.GameObjects.Arc[];
  colliders: Phaser.Physics.Arcade.StaticGroup | null;
  worldWidth: number;
  worldHeight: number;
  destroy: () => void;
}

function to2D(flat: number[], width: number, height: number): number[][] {
  const rows: number[][] = [];
  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      // Phaser tile index uses -1 for empty, 0-based for populated tiles
      const tileId = flat[y * width + x];
      row.push(tileId > 0 ? tileId - 1 : -1);
    }
    rows.push(row);
  }
  return rows;
}

/**
 * Renders any Tiled-compatible map definition into layered Phaser 4 Tilemaps,
 * warm ambient light halos, and optional Arcade Physics static colliders.
 */
export function buildPhaserMap(
  scene: Phaser.Scene,
  mapDef: TiledCompatibleMap,
  options: { withPhysicsColliders?: boolean } = {}
): BuiltTilemap {
  const worldWidth = mapDef.width * mapDef.tilewidth;
  const worldHeight = mapDef.height * mapDef.tileheight;

  const makeLayer = (data: number[], depth: number): [Phaser.Tilemaps.Tilemap, AnyTilemapLayer] => {
    const map = scene.make.tilemap({
      data: to2D(data, mapDef.width, mapDef.height),
      tileWidth: mapDef.tilewidth,
      tileHeight: mapDef.tileheight,
    });
    const tileset = map.addTilesetImage('tileset_main', 'tileset_main', 16, 16, 0, 0);
    if (!tileset) {
      throw new Error(`Failed to bind tileset_main for map ${mapDef.name}`);
    }
    const layer = map.createLayer(0, tileset, 0, 0);
    if (!layer) {
      throw new Error(`Failed to create tilemap layer for map ${mapDef.name}`);
    }
    layer.setDepth(depth);
    return [map, layer];
  };

  const [groundMap, groundLayer] = makeLayer(mapDef.layers.ground, 0);
  const [wallsMap, wallsLayer] = makeLayer(mapDef.layers.walls, 10);
  const [decorMap, decorLayer] = makeLayer(mapDef.layers.decor, 20);
  const [overlayMap, overlayLayer] = makeLayer(mapDef.layers.overlay, 4000);

  const lights: Phaser.GameObjects.Arc[] = [];
  let colliders: Phaser.Physics.Arcade.StaticGroup | null = null;

  if (options.withPhysicsColliders && scene.physics) {
    colliders = scene.physics.add.staticGroup();
  }

  for (const obj of mapDef.objects) {
    if (obj.type === 'light') {
      const radius = Number(obj.properties?.radius ?? 44);
      const rawColor = obj.properties?.color;
      const parsedColor =
        typeof rawColor === 'string' && rawColor.startsWith('#')
          ? parseInt(rawColor.slice(1), 16)
          : Number(rawColor ?? 0xffcc75);
      const color = Number.isFinite(parsedColor) ? parsedColor : 0xffcc75;
      const alpha = Number(obj.properties?.alpha ?? obj.properties?.intensity ?? 0.18);

      const outerGlow = scene.add
        .circle(obj.x, obj.y, radius, color, alpha * 0.55)
        .setDepth(4200)
        .setBlendMode(Phaser.BlendModes.ADD);
      const innerGlow = scene.add
        .circle(obj.x, obj.y, radius * 0.45, color, alpha)
        .setDepth(4201)
        .setBlendMode(Phaser.BlendModes.ADD);

      scene.tweens.add({
        targets: [outerGlow, innerGlow],
        alpha: { from: alpha * 0.65, to: alpha * 0.95 },
        duration: 1800 + Math.round(Math.random() * 900),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      lights.push(outerGlow, innerGlow);
    } else if (obj.type === 'collider' && colliders) {
      const rect = scene.add.rectangle(
        obj.x + obj.width / 2,
        obj.y + obj.height / 2,
        obj.width,
        obj.height,
        0x000000,
        0
      );
      scene.physics.add.existing(rect, true);
      colliders.add(rect);
    }
  }

  return {
    map: groundMap,
    groundLayer,
    wallsLayer,
    decorLayer,
    overlayLayer,
    lights,
    colliders,
    worldWidth,
    worldHeight,
    destroy: () => {
      try {
        if (groundLayer.scene) groundLayer.destroy();
        if (wallsLayer.scene) wallsLayer.destroy();
        if (decorLayer.scene) decorLayer.destroy();
        if (overlayLayer.scene) overlayLayer.destroy();
        groundMap.destroy();
        wallsMap.destroy();
        decorMap.destroy();
        overlayMap.destroy();
        lights.forEach((l) => {
          if (l.scene) l.destroy();
        });
        if (colliders && colliders.children) {
          colliders.clear(true, true);
        }
      } catch {
        // Scene shutdown already tore down display/physics lists
      }
    },
  };
}
