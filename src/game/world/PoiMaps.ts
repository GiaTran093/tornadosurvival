import type { SubMapDef } from './TileKit.ts';
import { T } from './TileKit.ts';

export type PoiId = 'gas' | 'supermarket' | 'police' | 'farm';

export interface PoiDef {
  name: string;
  outdoor: SubMapDef;
  indoor?: SubMapDef;
  /** Overworld position to return to. */
  ret: [number, number];
}

// helpers to keep defs readable
const dirt = (w: number, h: number): SubMapDef['fills'] => [[0, 0, w, h, T.dirt]];
const fenceBorder = (w: number, h: number, gapX: number, gapW: number): SubMapDef['fills'] => [
  [0, 0, w, 1, T.fence],
  [0, h - 1, gapX, 1, T.fence],
  [gapX + gapW, h - 1, w - gapX - gapW, 1, T.fence],
  [0, 0, 1, h, T.fence],
  [w - 1, 0, 1, h, T.fence],
  [gapX, h - 2, gapW, 2, T.mat],
];

const POIS: Record<PoiId, PoiDef> = {
  gas: {
    name: 'Trạm xăng',
    ret: [1250, 460],
    outdoor: {
      w: 46, h: 34,
      fills: [
        ...dirt(46, 34),
        [10, 7, 22, 13, T.concrete], // bãi bê tông
        [20, 20, 6, 13, T.path], // đường từ cổng vào bãi
        ...fenceBorder(46, 34, 20, 6),
      ],
      props: [
        { tex: 'canopy', x: 300, y: 190, s: 1 },
        { tex: 'gasPump', x: 280, y: 250, s: 1.4 },
        { tex: 'gasPump', x: 350, y: 255, s: 1.4 },
        { tex: 'gasPump', x: 420, y: 250, s: 1.4 },
        { tex: 'wreckCar', x: 240, y: 330, s: 1.2 },
        { tex: 'wreckCar', x: 480, y: 320, s: 1.1 },
        { tex: 'wreckProp', x: 400, y: 380, s: 1 },
        { tex: 'deadTree', x: 200, y: 420, s: 1.1 },
        { tex: 'deadTree', x: 540, y: 430, s: 1 },
        { tex: 'ruin', x: 520, y: 140, s: 1 },
      ],
      buildings: [{ tex: 'bldgGas', x: 330, y: 100, w: 56, h: 44 }],
      doors: [{ x: 335, y: 140, w: 20, h: 14, to: 'indoor', label: 'Vào văn phòng' }],
      loot: [
        { x: 250, y: 330, pool: 'gas' },
        { x: 420, y: 350, pool: 'gas' },
        { x: 500, y: 300, pool: 'gas' },
      ],
      spawn: [368, 470],
    },
    indoor: {
      w: 30, h: 20,
      fills: [
        [0, 0, 30, 20, T.wood],
        [0, 0, 30, 1, T.wall],
        [0, 19, 30, 1, T.wall],
        [0, 0, 1, 20, T.wall],
        [29, 0, 1, 20, T.wall],
        [4, 4, 22, 1, T.counter], // quầy thu ngân
        [4, 13, 7, 1, T.shelf],
        [19, 13, 7, 1, T.shelf],
        [12, 8, 6, 4, T.rug],
        [13, 18, 4, 1, T.mat], // cửa ra
      ],
      props: [],
      buildings: [],
      doors: [{ x: 208, y: 288, w: 64, h: 16, to: 'outdoor', label: 'Ra ngoài' }],
      loot: [
        { x: 120, y: 90, pool: 'gas' },
        { x: 300, y: 90, pool: 'gas' },
        { x: 200, y: 200, pool: 'interior' },
        { x: 340, y: 210, pool: 'interior' },
      ],
      spawn: [368, 272],
    },
  },

  supermarket: {
    name: 'Siêu thị',
    ret: [290, 430],
    outdoor: {
      w: 48, h: 35,
      fills: [
        ...dirt(48, 35),
        [8, 6, 32, 17, T.concrete], // bãi đỗ xe
        [23, 23, 6, 11, T.path],
        ...fenceBorder(48, 35, 21, 6),
      ],
      props: [
        { tex: 'wreckProp', x: 260, y: 250, s: 1 },
        { tex: 'wreckProp', x: 520, y: 230, s: 1 },
        { tex: 'deadTree', x: 180, y: 380, s: 1 },
        { tex: 'deadTree', x: 640, y: 400, s: 1.1 },
        { tex: 'ruin', x: 680, y: 140, s: 1 },
      ],
      buildings: [
        { tex: 'bldgShop', x: 300, y: 110, w: 72, h: 56 },
        { tex: 'building', x: 600, y: 100, w: 44, h: 64 },
      ],
      doors: [{ x: 330, y: 160, w: 22, h: 14, to: 'indoor', label: 'Vào cửa hàng' }],
      loot: [
        { x: 250, y: 300, pool: 'supermarket' },
        { x: 450, y: 280, pool: 'supermarket' },
        { x: 600, y: 350, pool: 'supermarket' },
      ],
      spawn: [384, 490],
    },
    indoor: {
      w: 38, h: 24,
      fills: [
        [0, 0, 38, 24, T.wood],
        [0, 0, 38, 1, T.wall],
        [0, 23, 38, 1, T.wall],
        [0, 0, 1, 24, T.wall],
        [37, 0, 1, 24, T.wall],
        // kệ hàng 2 dãy
        [4, 4, 12, 1, T.shelf],
        [4, 10, 12, 1, T.shelf],
        [22, 4, 12, 1, T.shelf],
        [22, 10, 12, 1, T.shelf],
        [4, 16, 30, 1, T.counter], // quầy thu ngân dài
        [16, 19, 6, 3, T.rug],
        [16, 22, 6, 1, T.mat],
      ],
      props: [],
      buildings: [],
      doors: [{ x: 256, y: 344, w: 96, h: 16, to: 'outdoor', label: 'Ra ngoài' }],
      loot: [
        { x: 100, y: 80, pool: 'supermarket' },
        { x: 300, y: 80, pool: 'supermarket' },
        { x: 500, y: 200, pool: 'supermarket' },
        { x: 200, y: 300, pool: 'interior' },
        { x: 460, y: 310, pool: 'interior' },
      ],
      spawn: [304, 336],
    },
  },

  police: {
    name: 'Đồn cảnh sát',
    ret: [1330, 810],
    outdoor: {
      w: 44, h: 33,
      fills: [
        ...dirt(44, 33),
        [8, 6, 26, 15, T.concrete],
        [21, 21, 5, 10, T.path],
        ...fenceBorder(44, 33, 19, 6),
      ],
      props: [
        { tex: 'wreckProp', x: 220, y: 300, s: 1 },
        { tex: 'wreckProp', x: 480, y: 280, s: 1 },
        { tex: 'deadTree', x: 180, y: 420, s: 1 },
        { tex: 'deadTree', x: 540, y: 430, s: 1 },
        { tex: 'ruin', x: 560, y: 160, s: 1 },
      ],
      buildings: [{ tex: 'bldgPolice', x: 320, y: 100, w: 64, h: 52 }],
      doors: [{ x: 330, y: 148, w: 20, h: 14, to: 'indoor', label: 'Vào đồn' }],
      loot: [
        { x: 250, y: 330, pool: 'police' },
        { x: 460, y: 340, pool: 'police' },
        { x: 540, y: 300, pool: 'police' },
      ],
      spawn: [352, 470],
    },
    indoor: {
      w: 28, h: 20,
      fills: [
        [0, 0, 28, 20, T.wood],
        [0, 0, 28, 1, T.wall],
        [0, 19, 28, 1, T.wall],
        [0, 0, 1, 20, T.wall],
        [27, 0, 1, 20, T.wall],
        [4, 4, 18, 1, T.counter],
        [4, 12, 6, 1, T.shelf],
        [18, 12, 6, 1, T.shelf],
        [11, 8, 6, 3, T.rug],
        [12, 18, 4, 1, T.mat],
      ],
      props: [],
      buildings: [],
      doors: [{ x: 192, y: 288, w: 64, h: 16, to: 'outdoor', label: 'Ra ngoài' }],
      loot: [
        { x: 110, y: 80, pool: 'police' },
        { x: 300, y: 90, pool: 'police' },
        { x: 210, y: 200, pool: 'interior' },
      ],
      spawn: [224, 272],
    },
  },

  farm: {
    name: 'Trang trại',
    ret: [280, 1010],
    outdoor: {
      w: 50, h: 36,
      fills: [
        ...dirt(50, 36),
        [6, 5, 30, 18, T.path], // luống đất khô (path = đất trồng)
        [5, 4, 32, 20, T.dirt],
        // hàng cây xen kẽ
        [8, 8, 24, 1, T.dirt],
        [8, 13, 24, 1, T.dirt],
        [8, 18, 24, 1, T.dirt],
        ...fenceBorder(50, 36, 22, 6),
      ],
      props: [
        { tex: 'deadTree', x: 200, y: 300, s: 1.1 },
        { tex: 'deadTree', x: 600, y: 280, s: 1 },
        { tex: 'deadTree', x: 480, y: 420, s: 0.9 },
        { tex: 'wreckProp', x: 680, y: 380, s: 1 },
        { tex: 'ruin', x: 240, y: 460, s: 1 },
      ],
      buildings: [{ tex: 'bldgBarn', x: 340, y: 100, w: 64, h: 48 }],
      doors: [{ x: 350, y: 142, w: 20, h: 14, to: 'indoor', label: 'Vào nhà kho' }],
      loot: [
        { x: 240, y: 320, pool: 'farm' },
        { x: 420, y: 330, pool: 'farm' },
        { x: 560, y: 360, pool: 'farm' },
        { x: 300, y: 470, pool: 'farm' },
      ],
      spawn: [400, 540],
    },
    indoor: {
      w: 30, h: 20,
      fills: [
        [0, 0, 30, 20, T.wood],
        [0, 0, 30, 1, T.wall],
        [0, 19, 30, 1, T.wall],
        [0, 0, 1, 20, T.wall],
        [29, 0, 1, 20, T.wall],
        [4, 4, 10, 2, T.shelf], // kệ cỏ khô
        [16, 4, 10, 2, T.shelf],
        [4, 12, 10, 2, T.shelf],
        [16, 12, 10, 2, T.shelf],
        [12, 17, 6, 1, T.mat],
      ],
      props: [],
      buildings: [],
      doors: [{ x: 192, y: 272, w: 96, h: 16, to: 'outdoor', label: 'Ra ngoài' }],
      loot: [
        { x: 110, y: 90, pool: 'farm' },
        { x: 350, y: 90, pool: 'farm' },
        { x: 220, y: 210, pool: 'interior' },
      ],
      spawn: [240, 260],
    },
  },
};

export function poiDef(id: PoiId): PoiDef {
  return POIS[id];
}
