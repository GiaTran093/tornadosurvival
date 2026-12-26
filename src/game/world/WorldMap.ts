import Phaser from 'phaser';
import { WORLD } from '../config.ts';

export interface LootSpot {
  x: number;
  y: number;
  pool: string;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Rectangle;
  taken: boolean;
  respawnAt: number;
}

export interface WorldData {
  colliders: Phaser.Physics.Arcade.StaticGroup;
  loot: LootSpot[];
  carSpawnX: number;
  carSpawnY: number;
  playerSpawnX: number;
  playerSpawnY: number;
}

/** Item pools per POI — what crates can drop. */
export const LOOT_POOLS: Record<string, string[]> = {
  supermarket: ['food_can', 'bread', 'medkit', 'part_seat_2', 'fuel_bottle'],
  gas: ['fuel_bottle', 'fuel_can', 'part_battery_2', 'medkit', 'planter'],
  police: ['medkit', 'part_armor_2', 'fuel_bottle', 'food_can', 'jerky'],
  farm: ['food_can', 'bread', 'part_wheel_2', 'part_wheel_3', 'planter'],
  home: ['part_engine_1', 'part_engine_2', 'food_can', 'fuel_bottle', 'planter', 'jerky'],
};

// ---------- MAP: một thế giới duy nhất, POI là khu vực ngoài trời ----------

const ROADS: { x: number; y: number; w: number; h: number }[] = [
  { x: 40, y: 520, w: 1520, h: 84 }, // main horizontal
  { x: 40, y: 880, w: 700, h: 72 }, // bottom-left horizontal
  { x: 260, y: 60, w: 84, h: 980 }, // left vertical
  { x: 760, y: 60, w: 84, h: 980 }, // middle vertical
  { x: 1240, y: 60, w: 84, h: 980 }, // right vertical
];

interface Prop {
  tex: string;
  x: number;
  y: number;
  s?: number;
  solid?: boolean;
  w?: number;
  h?: number;
}

/** Solid buildings (colliders). */
const BUILDINGS: Prop[] = [
  { tex: 'bldgShop', x: 200, y: 220, w: 72, h: 56 }, // siêu thị
  { tex: 'bldgGas', x: 1150, y: 210, w: 56, h: 44 }, // văn phòng trạm xăng
  { tex: 'bldgPolice', x: 1290, y: 620, w: 64, h: 52 }, // đồn cảnh sát
  { tex: 'bldgBarn', x: 200, y: 830, w: 64, h: 48 }, // nhà kho trang trại
  { tex: 'building', x: 1290, y: 900, w: 44, h: 64 }, // nhà player
];

/**
 * Themed props per POI — gas pumps, burnt wrecks, dead trees.
 * Non-solid unless marked (keeps walkways open).
 */
const PROPS: Prop[] = [
  // --- trạm xăng: canopy + cây xăng + xe cháy + cây đổ ---
  { tex: 'canopy', x: 1180, y: 300, s: 1 },
  { tex: 'gasPump', x: 1200, y: 340, s: 1.4 },
  { tex: 'gasPump', x: 1250, y: 345, s: 1.4 },
  { tex: 'gasPump', x: 1300, y: 340, s: 1.4 },
  { tex: 'wreckCar', x: 1170, y: 420, s: 1.2 },
  { tex: 'wreckCar', x: 1330, y: 400, s: 1.1 },
  { tex: 'wreckProp', x: 1220, y: 430, s: 1 },
  { tex: 'deadTree', x: 1160, y: 460, s: 1.1 },
  { tex: 'deadTree', x: 1360, y: 450, s: 1 },
  // --- siêu thị: xác xe + cây đổ quanh bãi ---
  { tex: 'wreckProp', x: 330, y: 260, s: 1 },
  { tex: 'deadTree', x: 160, y: 300, s: 1 },
  { tex: 'deadTree', x: 380, y: 320, s: 1.1 },
  // --- đồn cảnh sát ---
  { tex: 'wreckProp', x: 1400, y: 660, s: 1 },
  { tex: 'deadTree', x: 1240, y: 700, s: 1 },
  // --- trang trại ---
  { tex: 'deadTree', x: 380, y: 850, s: 1 },
  { tex: 'wreckProp', x: 480, y: 900, s: 1 },
  { tex: 'deadTree', x: 150, y: 950, s: 1.1 },
  // --- nhà player ---
  { tex: 'deadTree', x: 1420, y: 980, s: 1 },
  // --- decor thưa giữa các POI (không chắn đường chính) ---
  { tex: 'deadTree', x: 550, y: 200, s: 0.9 },
  { tex: 'ruin', x: 900, y: 350, s: 1 },
  { tex: 'deadTree', x: 1050, y: 800, s: 1 },
  { tex: 'ruin', x: 600, y: 1000, s: 1 },
  { tex: 'deadTree', x: 900, y: 1100, s: 0.9 },
  { tex: 'wreckProp', x: 200, y: 600, s: 1 },
  { tex: 'deadTree', x: 700, y: 700, s: 0.8 },
];

const FARM_FIELD = { x: 320, y: 700, w: 400, h: 260 };

/** Crate placements per POI. */
const LOOT_SPOTS: { x: number; y: number; pool: string }[] = [
  // trạm xăng — nhiều đồ nhất
  { x: 1190, y: 370, pool: 'gas' },
  { x: 1260, y: 380, pool: 'gas' },
  { x: 1320, y: 360, pool: 'gas' },
  { x: 1230, y: 440, pool: 'gas' },
  { x: 1180, y: 460, pool: 'gas' },
  { x: 1340, y: 440, pool: 'gas' },
  // siêu thị
  { x: 230, y: 300, pool: 'supermarket' },
  { x: 300, y: 260, pool: 'supermarket' },
  { x: 170, y: 340, pool: 'supermarket' },
  { x: 350, y: 350, pool: 'supermarket' },
  { x: 250, y: 380, pool: 'supermarket' },
  // đồn cảnh sát
  { x: 1330, y: 700, pool: 'police' },
  { x: 1400, y: 640, pool: 'police' },
  { x: 1250, y: 680, pool: 'police' },
  { x: 1380, y: 720, pool: 'police' },
  { x: 1300, y: 750, pool: 'police' },
  // trang trại
  { x: 250, y: 880, pool: 'farm' },
  { x: 400, y: 820, pool: 'farm' },
  { x: 500, y: 950, pool: 'farm' },
  { x: 350, y: 990, pool: 'farm' },
  { x: 180, y: 780, pool: 'farm' },
  // nhà player
  { x: 1250, y: 970, pool: 'home' },
  { x: 1400, y: 1000, pool: 'home' },
  { x: 1330, y: 1050, pool: 'home' },
];

const SIGNS: [string, number, number][] = [
  ['SIÊU THỊ', 236, 206],
  ['TRẠM XĂNG', 1178, 196],
  ['ĐỒN CẢNH SÁT', 1322, 606],
  ['TRANG TRẠI', 232, 816],
  ['NHÀ', 1316, 886],
];

export class WorldMap {
  static build(scene: Phaser.Scene): WorldData {
    const { width: W, height: H } = WORLD;

    // --- ground ---
    const g = scene.add.graphics();
    g.fillStyle(0x6e5f43); // đất khô
    g.fillRect(0, 0, W, H);
    g.fillStyle(0x7d6c4c, 0.55);
    for (let i = 0; i < 60; i += 1) {
      const px = (i * 397) % W;
      const py = (i * 211) % H;
      g.fillEllipse(px, py, 60 + (i % 5) * 30, 40 + (i % 4) * 20);
    }
    // farm field rows (dry crops)
    g.fillStyle(0x8a7a45);
    g.fillRect(FARM_FIELD.x, FARM_FIELD.y, FARM_FIELD.w, FARM_FIELD.h);
    g.fillStyle(0x9a8a4e);
    for (let ry = 0; ry < 8; ry += 1) {
      g.fillRect(FARM_FIELD.x + 8, FARM_FIELD.y + 10 + ry * 30, FARM_FIELD.w - 16, 14);
    }
    // roads
    for (const r of ROADS) {
      g.fillStyle(0x3a3d42);
      g.fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle(0x55585e);
      g.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12);
      g.fillStyle(0x8a8d92);
      const horizontal = r.w > r.h;
      if (horizontal) {
        for (let dx = r.x + 14; dx < r.x + r.w - 10; dx += 36) {
          g.fillRect(dx, r.y + r.h / 2 - 2, 18, 4);
        }
      } else {
        for (let dy = r.y + 14; dy < r.y + r.h - 10; dy += 36) {
          g.fillRect(r.x + r.w / 2 - 2, dy, 4, 18);
        }
      }
    }
    g.generateTexture('ground', W, H);
    g.destroy();
    scene.add.image(0, 0, 'ground').setOrigin(0, 0).setDepth(0);

    // --- props (visual) ---
    for (const p of PROPS) {
      scene.add.image(p.x, p.y, p.tex).setScale(p.s ?? 1).setDepth(2).setAlpha(0.95);
    }

    // --- colliders: buildings + world bounds only ---
    const colliders = scene.physics.add.staticGroup();
    const addCollider = (x: number, y: number, w: number, h: number) => {
      const r = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0);
      colliders.add(r);
      scene.physics.add.existing(r, true);
    };
    for (const b of BUILDINGS) {
      const img = scene.add.image(b.x, b.y, b.tex).setOrigin(0, 0).setDepth(5);
      scene.physics.add.existing(img, true);
      (img.body as Phaser.Physics.Arcade.Body).setSize(b.w ?? 50, b.h ?? 45);
    }
    // world bounds
    addCollider(-20, -20, W + 40, 20);
    addCollider(-20, H - 20, W + 40, 40);
    addCollider(-20, -20, 20, H + 40);
    addCollider(W, -20, 20, H + 40);

    // --- signs ---
    for (const [label, sx, sy] of SIGNS) {
      scene.add
        .text(sx, sy, label, { fontFamily: 'monospace', fontSize: '10px', color: '#f6f1de', backgroundColor: '#00000088', padding: { x: 3, y: 1 } })
        .setOrigin(0.5)
        .setDepth(6);
    }

    // --- loot crates (big + glow + bob) ---
    const loot: LootSpot[] = [];
    for (const spot of LOOT_SPOTS) {
      const glow = scene.add.rectangle(spot.x, spot.y - 18, 12, 44, 0xf4d35e, 0.1).setDepth(3);
      const sprite = scene.add.image(spot.x, spot.y, 'crate').setDepth(4).setScale(2);
      loot.push({ x: spot.x, y: spot.y, pool: spot.pool, sprite, glow, taken: false, respawnAt: 0 });
      scene.tweens.add({
        targets: sprite,
        y: spot.y - 3,
        duration: 900 + Math.random() * 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    return {
      colliders,
      loot,
      carSpawnX: 1360,
      carSpawnY: 960,
      playerSpawnX: 1320,
      playerSpawnY: 1020,
    };
  }
}
