import Phaser from 'phaser';
import type { LootSpot } from './WorldMap.ts';

export type PoiId = 'gas' | 'supermarket' | 'police' | 'farm';

export interface PoiMapData {
  colliders: Phaser.Physics.Arcade.StaticGroup;
  loot: LootSpot[];
  spawnX: number;
  spawnY: number;
  /** Overworld position to return to when leaving. */
  returnX: number;
  returnY: number;
  name: string;
}

interface PoiDef {
  name: string;
  w: number;
  h: number;
  pad: number;
  spawn: [number, number];
  ret: [number, number];
  buildings: { tex: string; x: number; y: number; w: number; h: number }[];
  props: { tex: string; x: number; y: number; s?: number }[];
  loot: { x: number; y: number; pool: string }[];
}

const POIS: Record<PoiId, PoiDef> = {
  gas: {
    name: 'Trạm xăng',
    w: 760, h: 560, pad: 0x55585e,
    spawn: [380, 500],
    ret: [1250, 450],
    buildings: [{ tex: 'bldgGas', x: 340, y: 110, w: 56, h: 44 }],
    props: [
      { tex: 'canopy', x: 330, y: 210, s: 1 },
      { tex: 'gasPump', x: 300, y: 260, s: 1.4 },
      { tex: 'gasPump', x: 370, y: 265, s: 1.4 },
      { tex: 'gasPump', x: 440, y: 260, s: 1.4 },
      { tex: 'wreckCar', x: 260, y: 340, s: 1.2 },
      { tex: 'wreckCar', x: 480, y: 330, s: 1.1 },
      { tex: 'wreckProp', x: 400, y: 360, s: 1 },
      { tex: 'deadTree', x: 220, y: 400, s: 1.1 },
      { tex: 'deadTree', x: 540, y: 420, s: 1 },
      { tex: 'ruin', x: 560, y: 160, s: 1 },
    ],
    loot: [
      { x: 300, y: 330, pool: 'gas' },
      { x: 420, y: 340, pool: 'gas' },
      { x: 500, y: 300, pool: 'gas' },
      { x: 240, y: 430, pool: 'gas' },
      { x: 540, y: 460, pool: 'gas' },
      { x: 380, y: 470, pool: 'gas' },
    ],
  },
  supermarket: {
    name: 'Siêu thị',
    w: 780, h: 560, pad: 0x55585e,
    spawn: [390, 500],
    ret: [290, 420],
    buildings: [
      { tex: 'bldgShop', x: 300, y: 130, w: 72, h: 56 },
      { tex: 'building', x: 580, y: 110, w: 44, h: 64 },
    ],
    props: [
      { tex: 'wreckProp', x: 240, y: 260, s: 1 },
      { tex: 'wreckProp', x: 500, y: 240, s: 1 },
      { tex: 'deadTree', x: 180, y: 380, s: 1 },
      { tex: 'deadTree', x: 620, y: 400, s: 1.1 },
      { tex: 'ruin', x: 660, y: 300, s: 1 },
    ],
    loot: [
      { x: 280, y: 280, pool: 'supermarket' },
      { x: 420, y: 270, pool: 'supermarket' },
      { x: 540, y: 300, pool: 'supermarket' },
      { x: 200, y: 450, pool: 'supermarket' },
      { x: 600, y: 470, pool: 'supermarket' },
    ],
  },
  police: {
    name: 'Đồn cảnh sát',
    w: 720, h: 540, pad: 0x4a4f58,
    spawn: [360, 480],
    ret: [1330, 800],
    buildings: [{ tex: 'bldgPolice', x: 320, y: 120, w: 64, h: 52 }],
    props: [
      { tex: 'wreckProp', x: 220, y: 300, s: 1 },
      { tex: 'wreckProp', x: 480, y: 280, s: 1 },
      { tex: 'deadTree', x: 180, y: 420, s: 1 },
      { tex: 'deadTree', x: 540, y: 430, s: 1 },
      { tex: 'ruin', x: 560, y: 180, s: 1 },
    ],
    loot: [
      { x: 260, y: 340, pool: 'police' },
      { x: 440, y: 350, pool: 'police' },
      { x: 540, y: 300, pool: 'police' },
      { x: 200, y: 460, pool: 'police' },
      { x: 580, y: 470, pool: 'police' },
    ],
  },
  farm: {
    name: 'Trang trại',
    w: 820, h: 580, pad: 0x6e5f43,
    spawn: [410, 520],
    ret: [280, 1000],
    buildings: [{ tex: 'bldgBarn', x: 340, y: 120, w: 64, h: 48 }],
    props: [
      { tex: 'deadTree', x: 200, y: 300, s: 1.1 },
      { tex: 'deadTree', x: 600, y: 280, s: 1 },
      { tex: 'deadTree', x: 480, y: 420, s: 0.9 },
      { tex: 'wreckProp', x: 680, y: 380, s: 1 },
      { tex: 'ruin', x: 240, y: 460, s: 1 },
    ],
    loot: [
      { x: 260, y: 330, pool: 'farm' },
      { x: 420, y: 320, pool: 'farm' },
      { x: 560, y: 350, pool: 'farm' },
      { x: 320, y: 460, pool: 'farm' },
      { x: 660, y: 480, pool: 'farm' },
      { x: 180, y: 470, pool: 'farm' },
    ],
  },
};

export function poiDef(id: PoiId): PoiDef {
  return POIS[id];
}

/** Build one POI's standalone map. Returns colliders + loot + spawn/exit data. */
export function buildPoiMap(scene: Phaser.Scene, id: PoiId): PoiMapData {
  const def = POIS[id];
  const { w: W, h: H } = def;

  // ground: dirt pad + concrete-ish border for built-up POIs
  const g = scene.add.graphics();
  g.fillStyle(def.pad);
  g.fillRect(0, 0, W, H);
  g.fillStyle(0x7d6c4c, 0.5);
  for (let i = 0; i < 24; i += 1) {
    g.fillEllipse((i * 173) % W, (i * 229) % H, 50 + (i % 4) * 26, 34 + (i % 3) * 18);
  }
  // farm crop rows
  if (id === 'farm') {
    g.fillStyle(0x8a7a45);
    g.fillRect(120, 200, 560, 200);
    g.fillStyle(0x9a8a4e);
    for (let ry = 0; ry < 6; ry += 1) {
      g.fillRect(130, 215 + ry * 30, 540, 13);
    }
  }
  // road strip at bottom where the exit is
  g.fillStyle(0x3a3d42);
  g.fillRect(W / 2 - 70, H - 70, 140, 60);
  g.generateTexture(`poi_${id}`, W, H);
  g.destroy();
  scene.add.image(0, 0, `poi_${id}`).setOrigin(0, 0).setDepth(0);

  for (const p of def.props) {
    scene.add.image(p.x, p.y, p.tex).setScale(p.s ?? 1).setDepth(2).setAlpha(0.95);
  }

  const colliders = scene.physics.add.staticGroup();
  const addCollider = (x: number, y: number, w: number, h: number) => {
    const r = scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0);
    colliders.add(r);
    scene.physics.add.existing(r, true);
  };
  for (const b of def.buildings) {
    const img = scene.add.image(b.x, b.y, b.tex).setOrigin(0, 0).setDepth(5);
    scene.physics.add.existing(img, true);
    (img.body as Phaser.Physics.Arcade.Body).setSize(b.w, b.h);
  }
  // bounds
  addCollider(-20, -20, W + 40, 20);
  addCollider(-20, H - 20, W + 40, 40);
  addCollider(-20, -20, 20, H + 40);
  addCollider(W, -20, 20, H + 40);

  // exit sign
  scene.add
    .text(W / 2, H - 82, 'LỐI RA', { fontFamily: 'monospace', fontSize: '10px', color: '#f4d35e', backgroundColor: '#00000066' })
    .setOrigin(0.5)
    .setDepth(6);

  // POI name sign
  scene.add
    .text(W / 2, 14, def.name.toUpperCase(), { fontFamily: 'monospace', fontSize: '14px', color: '#f6f1de', backgroundColor: '#00000088', padding: { x: 6, y: 2 } })
    .setOrigin(0.5)
    .setDepth(6);

  // loot
  const loot: LootSpot[] = [];
  for (const spot of def.loot) {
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
    spawnX: def.spawn[0],
    spawnY: def.spawn[1],
    returnX: def.ret[0],
    returnY: def.ret[1],
    name: def.name,
  };
}
