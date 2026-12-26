import Phaser from 'phaser';

export const TILE = 16;

/** Tile gids (1-based for Phaser tilemap data; 0 = empty). */
export const T = {
  dirt: 1,
  path: 2,
  concrete: 3,
  wood: 4,
  counter: 5,
  shelf: 6,
  fence: 7,
  wall: 8,
  mat: 9,
  rug: 10,
} as const;

/** Solid tiles the player cannot walk through. */
export const SOLID_TILES = [T.counter, T.shelf, T.fence, T.wall];

const TILE_COUNT = 10;

/** Paint the shared 16px tileset once per scene. */
export function makeTileset(scene: Phaser.Scene): void {
  if (scene.textures.exists('poiTiles')) {
    return;
  }
  const g = scene.add.graphics();
  const paint = (i: number, fn: (g: Phaser.GameObjects.Graphics) => void) => {
    g.save();
    g.translateCanvas(i * TILE, 0);
    fn(g);
    g.restore();
  };
  // 0 dirt / dry ground
  paint(0, (gg) => {
    gg.fillStyle(0x6e5f43);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x7d6c4c);
    gg.fillRect(2, 3, 4, 3);
    gg.fillRect(10, 9, 5, 4);
    gg.fillRect(6, 12, 3, 3);
  });
  // 1 dirt path
  paint(1, (gg) => {
    gg.fillStyle(0x7d6c4c);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x8a7a58);
    gg.fillRect(3, 4, 5, 3);
    gg.fillRect(9, 10, 6, 4);
  });
  // 2 concrete
  paint(2, (gg) => {
    gg.fillStyle(0x55585e);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x6d7178);
    gg.fillRect(2, 2, 6, 2);
    gg.fillStyle(0x45484d);
    gg.fillRect(9, 11, 5, 2);
  });
  // 3 wood floor
  paint(3, (gg) => {
    gg.fillStyle(0x7a5a34);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x5d4426);
    gg.fillRect(0, 7, TILE, 2);
    gg.fillRect(0, 15, TILE, 1);
  });
  // 4 counter
  paint(4, (gg) => {
    gg.fillStyle(0x8a5a35);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0xd9c9a8);
    gg.fillRect(0, 0, TILE, 5);
    gg.fillStyle(0x5d4426);
    gg.fillRect(0, 12, TILE, 4);
  });
  // 5 shelf
  paint(5, (gg) => {
    gg.fillStyle(0x6d7178);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x9aa0a6);
    gg.fillRect(2, 3, 5, 4);
    gg.fillRect(9, 3, 4, 4);
    gg.fillStyle(0x4a4f58);
    gg.fillRect(0, 9, TILE, 2);
  });
  // 6 fence
  paint(6, (gg) => {
    gg.fillStyle(0x7a5a34);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x5d4426);
    gg.fillRect(0, 5, TILE, 3);
    gg.fillRect(0, 12, TILE, 3);
  });
  // 7 wall
  paint(7, (gg) => {
    gg.fillStyle(0x4a4238);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0x5d5344);
    gg.fillRect(0, 0, TILE, 2);
    gg.fillRect(0, 8, TILE, 2);
  });
  // 8 door mat
  paint(8, (gg) => {
    gg.fillStyle(0x8a6a4a);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0xa8845c);
    gg.fillRect(2, 2, 12, 12);
  });
  // 9 rug
  paint(9, (gg) => {
    gg.fillStyle(0x8a3a3a);
    gg.fillRect(0, 0, TILE, TILE);
    gg.fillStyle(0xa85454);
    gg.fillRect(3, 3, 10, 10);
  });
  g.generateTexture('poiTiles', TILE * TILE_COUNT, TILE);
  g.destroy();
}

export interface SubMapDef {
  w: number; // tiles
  h: number; // tiles
  /** [tx, ty, tw, th, tileGid] fills */
  fills: [number, number, number, number, number][];
  props: { tex: string; x: number; y: number; s?: number }[];
  buildings: { tex: string; x: number; y: number; w: number; h: number }[];
  loot: { x: number; y: number; pool: string }[];
  /** Door triggers -> sub-map key ('outdoor' | 'indoor'). */
  doors: { x: number; y: number; w: number; h: number; to: string; label: string }[];
  spawn: [number, number]; // px
}

/** Build a tilemap layer for a sub-map def. Returns layer + pixel size. */
export function buildTileLayer(
  scene: Phaser.Scene,
  _key: string,
  def: SubMapDef,
): { layer: Phaser.Tilemaps.TilemapLayer; width: number; height: number } {
  const data: number[][] = [];
  for (let y = 0; y < def.h; y += 1) {
    data.push(new Array<number>(def.w).fill(0));
  }
  for (const [x, y, w, h, tile] of def.fills) {
    for (let ty = y; ty < y + h; ty += 1) {
      for (let tx = x; tx < x + w; tx += 1) {
        if (tx >= 0 && ty >= 0 && tx < def.w && ty < def.h) {
          data[ty][tx] = tile;
        }
      }
    }
  }
  const map = scene.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
  const tiles = map.addTilesetImage('poiTiles', 'poiTiles', TILE, TILE);
  if (!tiles) {
    throw new Error('poiTiles tileset missing');
  }
  const layer = map.createLayer(0, tiles, 0, 0);
  if (!layer) {
    throw new Error('tile layer failed');
  }
  layer.setCollision(SOLID_TILES);
  return { layer, width: def.w * TILE, height: def.h * TILE };
}
