import Phaser from 'phaser';
import { WORLD } from '../config.ts';

export interface Door {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the player appears after teleporting through this door. */
  targetX: number;
  targetY: number;
  label: string;
}

export interface LootSpot {
  x: number;
  y: number;
  /** POI id -> item pool key. */
  pool: string;
  sprite: Phaser.GameObjects.Image;
  taken: boolean;
  respawnAt: number;
}

export interface WorldData {
  colliders: Phaser.Physics.Arcade.StaticGroup;
  loot: LootSpot[];
  doors: Door[];
  carSpawnX: number;
  carSpawnY: number;
  playerSpawnX: number;
  playerSpawnY: number;
}

interface BuildingDef {
  tex: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Width/height of the physics collider (defaults to texture size). */
  cw?: number;
  ch?: number;
  door?: { dx: number; dy: number; dw: number; dh: number; targetX: number; targetY: number; label: string };
}

/** Item pools per POI — what crates can drop. */
export const LOOT_POOLS: Record<string, string[]> = {
  supermarket: ['food_can', 'bread', 'medkit', 'part_seat_2', 'fuel_bottle'],
  gas: ['fuel_bottle', 'fuel_can', 'part_battery_2', 'medkit'],
  police: ['medkit', 'part_armor_2', 'fuel_bottle', 'food_can'],
  farm: ['food_can', 'bread', 'part_wheel_2', 'part_wheel_3', 'fuel_bottle'],
  home: ['part_engine_1', 'part_engine_2', 'food_can', 'fuel_bottle'],
  interior: ['food_can', 'bread', 'medkit', 'part_engine_3', 'part_wheel_3', 'part_armor_2', 'fuel_can'],
};

const ROADS: { x: number; y: number; w: number; h: number }[] = [
  { x: 40, y: 520, w: 1520, h: 84 }, // main horizontal
  { x: 40, y: 880, w: 700, h: 72 }, // bottom-left horizontal
  { x: 260, y: 60, w: 84, h: 980 }, // left vertical
  { x: 760, y: 60, w: 84, h: 980 }, // middle vertical
  { x: 1240, y: 60, w: 84, h: 980 }, // right vertical
];

const BUILDINGS: BuildingDef[] = [
  // Supermarket — top-left block, enterable
  {
    tex: 'bldgShop', x: 180, y: 170, w: 72, h: 56,
    door: { dx: 205, dy: 222, dw: 22, dh: 14, targetX: 150, targetY: 1200, label: 'Siêu thị' },
  },
  // Gas station — top-right, enterable
  {
    tex: 'bldgGas', x: 1120, y: 170, w: 56, h: 44,
    door: { dx: 1140, dy: 210, dw: 18, dh: 12, targetX: 390, targetY: 1200, label: 'Trạm xăng' },
  },
  // Police station — right-middle, enterable
  {
    tex: 'bldgPolice', x: 1290, y: 470, w: 64, h: 52,
    door: { dx: 1310, dy: 518, dw: 20, dh: 12, targetX: 630, targetY: 1200, label: 'Đồn cảnh sát' },
  },
  // Farm barn — bottom-left, open-air
  { tex: 'bldgBarn', x: 170, y: 760, w: 64, h: 48 },
  // Player home — bottom-right
  { tex: 'building', x: 1330, y: 800, w: 52, h: 46 },
  // Scattered ruins for atmosphere
  { tex: 'building', x: 420, y: 200, w: 52, h: 46 },
  { tex: 'building', x: 950, y: 330, w: 52, h: 46 },
  { tex: 'building', x: 420, y: 950, w: 52, h: 46 },
  { tex: 'building', x: 1000, y: 950, w: 52, h: 46 },
  { tex: 'building', x: 150, y: 350, w: 52, h: 46 },
];

/** Fenced yards around enterable POIs: [x,y,w,h] colliders + door gap handled by doors. */
const FENCES: { x: number; y: number; w: number; h: number }[] = [
  // supermarket yard fence (gap at door side is approximated — solid is fine, door is on building)
  { x: 150, y: 140, w: 340, h: 12 },
  { x: 150, y: 140, w: 12, h: 140 },
  { x: 478, y: 140, w: 12, h: 140 },
  { x: 150, y: 268, w: 120, h: 12 },
  { x: 270, y: 268, w: 218, h: 12 },
  // gas station yard
  { x: 1080, y: 140, w: 240, h: 12 },
  { x: 1080, y: 140, w: 12, h: 110 },
  { x: 1308, y: 140, w: 12, h: 110 },
  { x: 1080, y: 238, w: 240, h: 12 },
  // police station yard
  { x: 1250, y: 440, w: 220, h: 12 },
  { x: 1250, y: 440, w: 12, h: 120 },
  { x: 1458, y: 440, w: 12, h: 120 },
  { x: 1250, y: 548, w: 90, h: 12 },
  { x: 1380, y: 548, w: 90, h: 12 },
];

/** Farm crop field rows (visual only on ground; a couple of colliders for realism). */
const FARM_FIELD = { x: 320, y: 700, w: 400, h: 260 };

/** Interior rooms in the sealed bottom strip. */
const ROOMS = [
  { id: 'supermarket', x: 60, y: 1150, w: 220, h: 120 },
  { id: 'gas', x: 320, y: 1150, w: 200, h: 120 },
  { id: 'police', x: 560, y: 1150, w: 200, h: 120 },
];

/** Crate placements: [x, y, pool] — 'interior' crates go inside rooms. */
const LOOT_SPOTS: { x: number; y: number; pool: string }[] = [
  // supermarket yard
  { x: 220, y: 250, pool: 'supermarket' },
  { x: 400, y: 160, pool: 'supermarket' },
  { x: 300, y: 240, pool: 'supermarket' },
  // gas station yard
  { x: 1160, y: 160, pool: 'gas' },
  { x: 1240, y: 225, pool: 'gas' },
  { x: 1100, y: 220, pool: 'gas' },
  // police yard
  { x: 1300, y: 535, pool: 'police' },
  { x: 1400, y: 460, pool: 'police' },
  // farm
  { x: 200, y: 830, pool: 'farm' },
  { x: 380, y: 780, pool: 'farm' },
  { x: 500, y: 920, pool: 'farm' },
  { x: 350, y: 950, pool: 'farm' },
  // home
  { x: 1290, y: 860, pool: 'home' },
  { x: 1420, y: 880, pool: 'home' },
  // interiors (pool 'interior' = rare loot)
  { x: 110, y: 1190, pool: 'interior' },
  { x: 200, y: 1210, pool: 'interior' },
  { x: 370, y: 1190, pool: 'interior' },
  { x: 450, y: 1210, pool: 'interior' },
  { x: 610, y: 1190, pool: 'interior' },
  { x: 700, y: 1210, pool: 'interior' },
];

export class WorldMap {
  static build(scene: Phaser.Scene): WorldData {
    const { width: W, height: H } = WORLD;

    // --- ground: one big generated texture ---
    const g = scene.add.graphics();
    g.fillStyle(0x4a5d33);
    g.fillRect(0, 0, W, H);
    // dirt patches
    g.fillStyle(0x5d5236, 0.5);
    for (let i = 0; i < 40; i += 1) {
      const px = (i * 397) % W;
      const py = (i * 211) % H;
      g.fillEllipse(px, py, 60 + (i % 5) * 30, 40 + (i % 4) * 20);
    }
    // farm field rows
    g.fillStyle(0x6d5a2e);
    g.fillRect(FARM_FIELD.x, FARM_FIELD.y, FARM_FIELD.w, FARM_FIELD.h);
    g.fillStyle(0x7d6b38);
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
    // interior rooms floor
    for (const room of ROOMS) {
      g.fillStyle(0x3d4148);
      g.fillRect(room.x, room.y, room.w, room.h);
      g.fillStyle(0x4a4e56);
      g.fillRect(room.x + 6, room.y + 6, room.w - 12, room.h - 12);
    }
    g.generateTexture('ground', W, H);
    g.destroy();
    scene.add.image(0, 0, 'ground').setOrigin(0, 0).setDepth(0);

    // --- colliders ---
    const colliders = scene.physics.add.staticGroup();
    const addCollider = (x: number, y: number, w: number, h: number) => {
      const r = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0);
      colliders.add(r);
      scene.physics.add.existing(r, true);
    };

    // buildings solid
    for (const b of BUILDINGS) {
      const w = b.cw ?? b.w;
      const h = b.ch ?? b.h;
      const img = scene.add.image(b.x, b.y, b.tex).setOrigin(0, 0).setDepth(5);
      scene.physics.add.existing(img, true);
      (img.body as Phaser.Physics.Arcade.Body).setSize(w, h);
    }
    // fences
    for (const f of FENCES) {
      addCollider(f.x, f.y, f.w, f.h);
    }
    // world bounds
    addCollider(-20, -20, W + 40, 20);
    addCollider(-20, H - 20, W + 40, 40);
    addCollider(-20, -20, 20, H + 40);
    addCollider(W, -20, 20, H + 40);
    // sealed wall between world and interior strip
    addCollider(0, WORLD.interiorWallY, W, 14);
    // interior room walls
    for (const room of ROOMS) {
      const t = 10;
      addCollider(room.x - t, room.y - t, room.w + t * 2, t); // top
      addCollider(room.x - t, room.y + room.h, room.w + t * 2, t); // bottom
      addCollider(room.x - t, room.y - t, t, room.h + t * 2); // left
      addCollider(room.x + room.w, room.y - t, t, room.h + t * 2); // right
    }

    // --- doors ---
    const doors: Door[] = [];
    for (const b of BUILDINGS) {
      if (b.door) {
        doors.push({ x: b.door.dx, y: b.door.dy, w: b.door.dw, h: b.door.dh, targetX: b.door.targetX, targetY: b.door.targetY, label: b.door.label });
      }
    }
    // exit doors inside each room (bottom-center)
    for (const room of ROOMS) {
      doors.push({
        x: room.x + room.w / 2 - 16,
        y: room.y + room.h - 16,
        w: 32,
        h: 14,
        // back outside, in front of the building door
        targetX: room.x + room.w / 2,
        targetY: room.y - 30,
        label: 'Ra ngoài',
      });
      // fix exit target per room: map room -> its building door position
      const building = BUILDINGS.find((bd) => bd.door?.label === LOOT_LABEL[room.id]);
      if (building?.door) {
        doors[doors.length - 1].targetX = building.door.dx + building.door.dw / 2;
        doors[doors.length - 1].targetY = building.door.dy + building.door.dh + 26;
      }
    }

    // --- loot crates ---
    const loot: LootSpot[] = [];
    for (const spot of LOOT_SPOTS) {
      const sprite = scene.add.image(spot.x, spot.y, 'crate').setDepth(4);
      loot.push({ x: spot.x, y: spot.y, pool: spot.pool, sprite, taken: false, respawnAt: 0 });
    }

    return {
      colliders,
      loot,
      doors,
      carSpawnX: 1330,
      carSpawnY: 900,
      playerSpawnX: 1300,
      playerSpawnY: 940,
    };
  }
}

const LOOT_LABEL: Record<string, string> = {
  supermarket: 'Siêu thị',
  gas: 'Trạm xăng',
  police: 'Đồn cảnh sát',
};
