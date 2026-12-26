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
  pool: string;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Rectangle;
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
  cw?: number;
  ch?: number;
  /** If set, walking into this rect teleports the player. */
  door?: { dx: number; dy: number; dw: number; dh: number; targetX: number; targetY: number; label: string };
}

/** Item pools per area — what crates can drop. */
export const LOOT_POOLS: Record<string, string[]> = {
  supermarket: ['food_can', 'bread', 'medkit', 'part_seat_2', 'fuel_bottle'],
  gas: ['fuel_bottle', 'fuel_can', 'part_battery_2', 'medkit', 'planter'],
  police: ['medkit', 'part_armor_2', 'fuel_bottle', 'food_can'],
  farm: ['food_can', 'bread', 'part_wheel_2', 'part_wheel_3', 'planter'],
  home: ['part_engine_1', 'part_engine_2', 'food_can', 'fuel_bottle', 'planter', 'jerky'],
  interior: ['food_can', 'bread', 'jerky', 'medkit', 'planter_big', 'part_engine_3', 'part_wheel_3', 'part_armor_2', 'fuel_can'],
};

// ---------- OVERWORLD (y 0..1100): arid ruins, roads connect POIs ----------

const ROADS: { x: number; y: number; w: number; h: number }[] = [
  { x: 40, y: 520, w: 1520, h: 84 }, // main horizontal
  { x: 40, y: 880, w: 700, h: 72 }, // bottom-left horizontal
  { x: 260, y: 60, w: 84, h: 980 }, // left vertical
  { x: 760, y: 60, w: 84, h: 980 }, // middle vertical
  { x: 1240, y: 60, w: 84, h: 980 }, // right vertical
];

const OVERWORLD_BUILDINGS: BuildingDef[] = [
  // POI landmarks (their gates teleport into the themed submaps)
  { tex: 'bldgShop', x: 180, y: 170, w: 72, h: 56 },
  { tex: 'bldgGas', x: 1120, y: 170, w: 56, h: 44 },
  { tex: 'bldgPolice', x: 1290, y: 470, w: 64, h: 52 },
  // Farm barn — enterable straight into its interior room
  {
    tex: 'bldgBarn', x: 170, y: 760, w: 64, h: 48,
    door: { dx: 186, dy: 806, dw: 20, dh: 12, targetX: 900, targetY: 1640, label: 'Nhà kho' },
  },
  // Player home (nhà player, không phải nhà sụp)
  { tex: 'building', x: 1330, y: 800, w: 52, h: 46 },
];

/** Fenced yards with a GATE gap on the road side. Segments only. */
const OVERWORLD_FENCES: { x: number; y: number; w: number; h: number }[] = [
  // supermarket yard: gate gap at bottom-center (x ~330-370)
  { x: 150, y: 140, w: 340, h: 12 },
  { x: 150, y: 140, w: 12, h: 150 },
  { x: 478, y: 140, w: 12, h: 150 },
  { x: 150, y: 290, w: 165, h: 12 },
  { x: 375, y: 290, w: 115, h: 12 },
  // gas station yard: gate gap at bottom-center (x ~1180-1230)
  { x: 1080, y: 140, w: 240, h: 12 },
  { x: 1080, y: 140, w: 12, h: 120 },
  { x: 1308, y: 140, w: 12, h: 120 },
  { x: 1080, y: 250, w: 95, h: 12 },
  { x: 1245, y: 250, w: 75, h: 12 },
  // police yard: gate gap at bottom-center (x ~1340-1380)
  { x: 1250, y: 440, w: 220, h: 12 },
  { x: 1250, y: 440, w: 12, h: 130 },
  { x: 1458, y: 440, w: 12, h: 130 },
  { x: 1250, y: 560, w: 85, h: 12 },
  { x: 1385, y: 560, w: 85, h: 12 },
];

/** Gate doors on the overworld -> teleport into the themed submap. */
const OVERWORLD_GATES: Door[] = [
  { x: 322, y: 286, w: 52, h: 16, targetX: 735, targetY: 1330, label: 'Siêu thị' },
  { x: 1175, y: 246, w: 55, h: 16, targetX: 255, targetY: 1330, label: 'Trạm xăng' },
  { x: 1330, y: 556, w: 55, h: 16, targetX: 1215, targetY: 1330, label: 'Đồn cảnh sát' },
];

const FARM_FIELD = { x: 320, y: 700, w: 400, h: 260 };

// ---------- SUBMAPS (y 1150..1490): each POI is its own little map ----------

interface SubmapDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ground pad color drawn under everything. */
  pad: number;
  buildings: BuildingDef[];
  /** Fence rects (perimeter with exit gap already split). */
  fences: { x: number; y: number; w: number; h: number }[];
  /** Exit door back to the overworld gate. */
  exit: Door;
  loot: { x: number; y: number; pool: string }[];
}

const SUBMAPS: SubmapDef[] = [
  {
    id: 'gas',
    x: 40, y: 1150, w: 430, h: 340, pad: 0x55585e,
    buildings: [
      // gas office — enterable
      {
        tex: 'bldgGas', x: 60, y: 1180, w: 56, h: 44,
        door: { dx: 76, dy: 1218, dw: 18, dh: 12, targetX: 150, targetY: 1620, label: 'Văn phòng' },
      },
      // canopy pillars (decor colliders)
    ],
    fences: [
      { x: 40, y: 1150, w: 430, h: 12 },
      { x: 40, y: 1150, w: 12, h: 340 },
      { x: 458, y: 1150, w: 12, h: 340 },
      { x: 40, y: 1478, w: 175, h: 12 },
      { x: 290, y: 1478, w: 178, h: 12 },
    ],
    exit: { x: 205, y: 1474, w: 60, h: 16, targetX: 1202, targetY: 268, label: 'Ra đường' },
    loot: [
      { x: 120, y: 1260, pool: 'gas' },
      { x: 200, y: 1300, pool: 'gas' },
      { x: 330, y: 1240, pool: 'gas' },
      { x: 380, y: 1400, pool: 'gas' },
      { x: 140, y: 1420, pool: 'gas' },
    ],
  },
  {
    id: 'supermarket',
    x: 520, y: 1150, w: 430, h: 340, pad: 0x55585e,
    buildings: [
      // big shop — enterable
      {
        tex: 'bldgShop', x: 620, y: 1170, w: 72, h: 56,
        door: { dx: 650, dy: 1212, dw: 22, dh: 14, targetX: 420, targetY: 1620, label: 'Cửa hàng' },
      },
    ],
    fences: [
      { x: 520, y: 1150, w: 430, h: 12 },
      { x: 520, y: 1150, w: 12, h: 340 },
      { x: 938, y: 1150, w: 12, h: 340 },
      { x: 520, y: 1478, w: 175, h: 12 },
      { x: 755, y: 1478, w: 175, h: 12 },
    ],
    exit: { x: 685, y: 1474, w: 60, h: 16, targetX: 348, targetY: 308, label: 'Ra đường' },
    loot: [
      { x: 600, y: 1290, pool: 'supermarket' },
      { x: 760, y: 1240, pool: 'supermarket' },
      { x: 850, y: 1320, pool: 'supermarket' },
      { x: 580, y: 1420, pool: 'supermarket' },
      { x: 900, y: 1430, pool: 'supermarket' },
    ],
  },
  {
    id: 'police',
    x: 1000, y: 1150, w: 430, h: 340, pad: 0x4a4f58,
    buildings: [
      {
        tex: 'bldgPolice', x: 1180, y: 1180, w: 64, h: 52,
        door: { dx: 1200, dy: 1224, dw: 20, dh: 12, targetX: 690, targetY: 1620, label: 'Đồn công an' },
      },
    ],
    fences: [
      { x: 1000, y: 1150, w: 430, h: 12 },
      { x: 1000, y: 1150, w: 12, h: 340 },
      { x: 1418, y: 1150, w: 12, h: 340 },
      { x: 1000, y: 1478, w: 175, h: 12 },
      { x: 1235, y: 1478, w: 195, h: 12 },
    ],
    exit: { x: 1165, y: 1474, w: 60, h: 16, targetX: 1357, targetY: 592, label: 'Ra đường' },
    loot: [
      { x: 1080, y: 1290, pool: 'police' },
      { x: 1330, y: 1260, pool: 'police' },
      { x: 1380, y: 1400, pool: 'police' },
      { x: 1060, y: 1430, pool: 'police' },
      { x: 1290, y: 1440, pool: 'police' },
    ],
  },
];

// ---------- INTERIORS (y 1560..1740): small rooms, exit back to submap ----------

const ROOMS = [
  { id: 'gas', x: 60, y: 1580, w: 200, h: 140, exitX: 85, exitY: 1234 },
  { id: 'supermarket', x: 320, y: 1580, w: 220, h: 140, exitX: 661, exitY: 1232 },
  { id: 'police', x: 580, y: 1580, w: 200, h: 140, exitX: 1210, exitY: 1244 },
  { id: 'barn', x: 820, y: 1580, w: 200, h: 140, exitX: 196, exitY: 824 },
];

/** Crate placements. */
const LOOT_SPOTS: { x: number; y: number; pool: string }[] = [
  // overworld POI yards (outside the gates)
  { x: 220, y: 250, pool: 'supermarket' },
  { x: 400, y: 160, pool: 'supermarket' },
  { x: 1160, y: 160, pool: 'gas' },
  { x: 1240, y: 225, pool: 'gas' },
  { x: 1300, y: 535, pool: 'police' },
  { x: 1400, y: 460, pool: 'police' },
  // farm (open air)
  { x: 200, y: 830, pool: 'farm' },
  { x: 380, y: 780, pool: 'farm' },
  { x: 500, y: 920, pool: 'farm' },
  { x: 350, y: 950, pool: 'farm' },
  // home
  { x: 1290, y: 860, pool: 'home' },
  { x: 1420, y: 880, pool: 'home' },
  // interiors — rare loot
  { x: 110, y: 1630, pool: 'interior' },
  { x: 200, y: 1660, pool: 'interior' },
  { x: 380, y: 1630, pool: 'interior' },
  { x: 480, y: 1660, pool: 'interior' },
  { x: 640, y: 1630, pool: 'interior' },
  { x: 730, y: 1660, pool: 'interior' },
  { x: 880, y: 1630, pool: 'interior' },
  { x: 960, y: 1660, pool: 'interior' },
];

export class WorldMap {
  static build(scene: Phaser.Scene): WorldData {
    const { width: W, height: H } = WORLD;

    // --- ground ---
    const g = scene.add.graphics();
    // arid base (phase-1 vibe: dry, dusty, post-climate-change)
    g.fillStyle(0x6e5f43);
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
    // submap concrete pads
    for (const sm of SUBMAPS) {
      g.fillStyle(sm.pad);
      g.fillRect(sm.x, sm.y, sm.w, sm.h);
      g.fillStyle(0x6d7178);
      g.fillRect(sm.x + 8, sm.y + 8, sm.w - 16, sm.h - 16);
    }
    // interior room floors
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
    const addBuilding = (b: BuildingDef) => {
      const img = scene.add.image(b.x, b.y, b.tex).setOrigin(0, 0).setDepth(5);
      scene.physics.add.existing(img, true);
      (img.body as Phaser.Physics.Arcade.Body).setSize(b.cw ?? b.w, b.ch ?? b.h);
    };

    // overworld buildings + fences
    for (const b of OVERWORLD_BUILDINGS) {
      addBuilding(b);
    }
    // POI name signs floating above landmarks
    const signs: [string, number, number][] = [
      ['SIÊU THỊ', 216, 158],
      ['TRẠM XĂNG', 1148, 158],
      ['ĐỒN CẢNH SÁT', 1322, 458],
      ['TRANG TRẠI', 202, 826],
      ['NHÀ', 1356, 788],
    ];
    for (const [label, sx, sy] of signs) {
      scene.add
        .text(sx, sy, label, { fontFamily: 'monospace', fontSize: '10px', color: '#f6f1de', backgroundColor: '#00000088', padding: { x: 3, y: 1 } })
        .setOrigin(0.5)
        .setDepth(6);
    }
    // gate signs
    for (const gate of OVERWORLD_GATES) {
      scene.add
        .text(gate.x + gate.w / 2, gate.y + gate.h + 8, `→ ${gate.label.toUpperCase()}`, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#f4d35e',
          backgroundColor: '#00000066',
        })
        .setOrigin(0.5)
        .setDepth(6);
    }
    for (const f of OVERWORLD_FENCES) {
      addCollider(f.x, f.y, f.w, f.h);
    }
    // submap buildings + fences
    for (const sm of SUBMAPS) {
      for (const b of sm.buildings) {
        addBuilding(b);
      }
      for (const f of sm.fences) {
        addCollider(f.x, f.y, f.w, f.h);
      }
      scene.add
        .text(sm.exit.x + sm.exit.w / 2, sm.exit.y - 10, 'LỐI RA', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#f4d35e',
          backgroundColor: '#00000066',
        })
        .setOrigin(0.5)
        .setDepth(6);
    }
    // world bounds
    addCollider(-20, -20, W + 40, 20);
    addCollider(-20, H - 20, W + 40, 40);
    addCollider(-20, -20, 20, H + 40);
    addCollider(W, -20, 20, H + 40);
    // sealed walls between bands
    addCollider(0, WORLD.interiorWallY, W, 14);
    addCollider(0, 1525, W, 14); // submap | interior wall
    // interior room walls
    for (const room of ROOMS) {
      const t = 10;
      addCollider(room.x - t, room.y - t, room.w + t * 2, t);
      addCollider(room.x - t, room.y + room.h, room.w + t * 2, t);
      addCollider(room.x - t, room.y - t, t, room.h + t * 2);
      addCollider(room.x + room.w, room.y - t, t, room.h + t * 2);
    }

    // --- doors ---
    const doors: Door[] = [...OVERWORLD_GATES];
    for (const b of OVERWORLD_BUILDINGS) {
      if (b.door) {
        doors.push({ x: b.door.dx, y: b.door.dy, w: b.door.dw, h: b.door.dh, targetX: b.door.targetX, targetY: b.door.targetY, label: b.door.label });
      }
    }
    for (const sm of SUBMAPS) {
      doors.push(sm.exit);
      for (const b of sm.buildings) {
        if (b.door) {
          doors.push({ x: b.door.dx, y: b.door.dy, w: b.door.dw, h: b.door.dh, targetX: b.door.targetX, targetY: b.door.targetY, label: b.door.label });
        }
      }
    }
    for (const room of ROOMS) {
      doors.push({
        x: room.x + room.w / 2 - 16,
        y: room.y + room.h - 16,
        w: 32,
        h: 14,
        targetX: room.exitX,
        targetY: room.exitY,
        label: 'Ra ngoài',
      });
    }

    // --- loot crates ---
    const loot: LootSpot[] = [];
    const allSpots = [...LOOT_SPOTS];
    for (const sm of SUBMAPS) {
      for (const s of sm.loot) {
        allSpots.push(s);
      }
    }
    for (const spot of allSpots) {
      // glow pillar so loot is easy to spot across the sparse map
      const glow = scene.add.rectangle(spot.x, spot.y - 18, 12, 44, 0xf4d35e, 0.1).setDepth(3);
      const sprite = scene.add.image(spot.x, spot.y, 'crate').setDepth(4).setScale(2);
      loot.push({ x: spot.x, y: spot.y, pool: spot.pool, sprite, glow, taken: false, respawnAt: 0 });
      // gentle bob so crates catch the eye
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
      doors,
      carSpawnX: 1330,
      carSpawnY: 900,
      playerSpawnX: 1300,
      playerSpawnY: 940,
    };
  }
}
