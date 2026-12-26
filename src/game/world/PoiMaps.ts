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

/** Fence border with gaps [tileX, tileW] along the bottom edge (gates). */
const fenceBorder = (w: number, h: number, gaps: [number, number][]): SubMapDef['fills'] => {
  const bottom: SubMapDef['fills'] = [];
  let x = 0;
  for (const [gx, gw] of gaps) {
    if (gx > x) {
      bottom.push([x, h - 1, gx - x, 1, T.fence]);
    }
    x = gx + gw;
  }
  if (x < w) {
    bottom.push([x, h - 1, w - x, 1, T.fence]);
  }
  return [
    [0, 0, w, 1, T.fence],
    ...bottom,
    [0, 0, 1, h, T.fence],
    [w - 1, 0, 1, h, T.fence],
  ];
};

// Interior wall box helper (walls on the border, wood floor inside).
const roomShell = (w: number, h: number): SubMapDef['fills'] => [
  [1, 1, w - 2, h - 2, T.wood],
  [0, 0, w, 1, T.wall],
  [0, h - 1, w, 1, T.wall],
  [0, 0, 1, h, T.wall],
  [w - 1, 0, 1, h, T.wall],
];

const POIS: Record<PoiId, PoiDef> = {
  gas: {
    name: 'Trạm xăng',
    ret: [1250, 460],
    outdoor: {
      w: 36, h: 26,
      fills: [
        ...dirt(36, 26),
        [8, 5, 20, 11, T.concrete], // bãi bê tông
        [16, 16, 4, 9, T.path], // đường từ cổng vào bãi
        ...fenceBorder(36, 26, [[4, 4], [15, 5]]), // lối ra (trái) + cổng vào (giữa)
      ],
      props: [
        { tex: 'canopy', x: 270, y: 118, s: 1 },
        { tex: 'gasPump', x: 295, y: 168, s: 1.3 },
        { tex: 'gasPump', x: 345, y: 173, s: 1.3 },
        { tex: 'gasPump', x: 395, y: 168, s: 1.3 },
        { tex: 'wreckCar', x: 170, y: 300, s: 1.1 },
        { tex: 'wreckCar', x: 430, y: 292, s: 1 },
        { tex: 'wreckProp', x: 490, y: 330, s: 1 },
        { tex: 'deadTree', x: 110, y: 345, s: 1 },
        { tex: 'deadTree', x: 520, y: 190, s: 1 },
        { tex: 'deadTree', x: 60, y: 210, s: 0.9 },
        { tex: 'pole', x: 230, y: 305, s: 1 },
        { tex: 'pole', x: 460, y: 355, s: 1 },
      ],
      buildings: [
        { tex: 'bldgGas', x: 285, y: 70, w: 56, h: 44 }, // văn phòng — vào được
        { tex: 'building', x: 90, y: 60, w: 44, h: 64 }, // nhà đổ nát
        { tex: 'ruin', x: 480, y: 215, w: 28, h: 22 }, // đống đổ nát
      ],
      doors: [{ x: 300, y: 106, w: 26, h: 16, to: 'indoor', label: 'Vào văn phòng' }],
      loot: [
        { x: 180, y: 320, pool: 'gas' },
        { x: 360, y: 325, pool: 'gas' },
        { x: 450, y: 255, pool: 'gas' },
        { x: 140, y: 275, pool: 'gas' },
      ],
      spawn: [288, 352],
    },
    indoor: {
      w: 30, h: 20,
      fills: [
        ...roomShell(30, 20),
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
      w: 36, h: 26,
      fills: [
        ...dirt(36, 26),
        [6, 4, 24, 14, T.concrete], // bãi đỗ xe
        [16, 16, 4, 9, T.path],
        ...fenceBorder(36, 26, [[4, 4], [15, 5]]),
      ],
      props: [
        { tex: 'wreckProp', x: 170, y: 305, s: 1 },
        { tex: 'wreckProp', x: 420, y: 315, s: 1 },
        { tex: 'wreckProp', x: 520, y: 150, s: 1 },
        { tex: 'wreckCar', x: 480, y: 320, s: 1 },
        { tex: 'deadTree', x: 120, y: 345, s: 1 },
        { tex: 'deadTree', x: 545, y: 330, s: 1.1 },
        { tex: 'ruin', x: 60, y: 300, s: 1 },
        { tex: 'pole', x: 250, y: 335, s: 1 },
        { tex: 'pole', x: 470, y: 365, s: 1 },
      ],
      buildings: [
        { tex: 'bldgShop', x: 250, y: 60, w: 72, h: 56 }, // cửa hàng — vào được
        { tex: 'building', x: 90, y: 70, w: 44, h: 64 }, // nhà đổ nát
        { tex: 'ruin', x: 470, y: 230, w: 28, h: 22 },
      ],
      doors: [{ x: 272, y: 110, w: 30, h: 16, to: 'indoor', label: 'Vào cửa hàng' }],
      loot: [
        { x: 180, y: 330, pool: 'supermarket' },
        { x: 380, y: 335, pool: 'supermarket' },
        { x: 510, y: 280, pool: 'supermarket' },
        { x: 150, y: 255, pool: 'supermarket' },
      ],
      spawn: [288, 352],
    },
    indoor: {
      w: 38, h: 24,
      fills: [
        ...roomShell(38, 24),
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
      w: 36, h: 26,
      fills: [
        ...dirt(36, 26),
        [7, 5, 22, 13, T.concrete],
        [16, 16, 4, 9, T.path],
        ...fenceBorder(36, 26, [[4, 4], [15, 5]]),
      ],
      props: [
        { tex: 'wreckProp', x: 170, y: 310, s: 1 },
        { tex: 'wreckProp', x: 430, y: 300, s: 1 },
        { tex: 'wreckCar', x: 500, y: 340, s: 1 },
        { tex: 'deadTree', x: 120, y: 350, s: 1 },
        { tex: 'deadTree', x: 540, y: 200, s: 1 },
        { tex: 'ruin', x: 70, y: 280, s: 1 },
        { tex: 'pole', x: 240, y: 340, s: 1 },
        { tex: 'pole', x: 480, y: 370, s: 1 },
      ],
      buildings: [
        { tex: 'bldgPolice', x: 255, y: 65, w: 64, h: 52 }, // đồn — vào được
        { tex: 'building', x: 400, y: 75, w: 44, h: 64 }, // nhà đổ nát
        { tex: 'ruin', x: 120, y: 200, w: 28, h: 22 },
      ],
      doors: [{ x: 272, y: 110, w: 28, h: 16, to: 'indoor', label: 'Vào đồn' }],
      loot: [
        { x: 160, y: 325, pool: 'police' },
        { x: 370, y: 330, pool: 'police' },
        { x: 480, y: 265, pool: 'police' },
        { x: 200, y: 270, pool: 'police' },
      ],
      spawn: [288, 352],
    },
    indoor: {
      w: 28, h: 20,
      fills: [
        ...roomShell(28, 20),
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
      w: 38, h: 26,
      fills: [
        ...dirt(38, 26),
        // luống đất khô: các dải path xen kẽ
        [5, 4, 22, 2, T.path],
        [5, 7, 22, 2, T.path],
        [5, 10, 22, 2, T.path],
        [5, 13, 22, 2, T.path],
        [5, 16, 22, 2, T.path],
        [17, 17, 4, 8, T.path], // đường từ cổng vào
        ...fenceBorder(38, 26, [[4, 4], [16, 6]]),
      ],
      props: [
        { tex: 'deadTree', x: 150, y: 300, s: 1.1 },
        { tex: 'deadTree', x: 330, y: 280, s: 1 },
        { tex: 'deadTree', x: 540, y: 320, s: 0.9 },
        { tex: 'wreckProp', x: 560, y: 360, s: 1 },
        { tex: 'ruin', x: 420, y: 350, s: 1 },
        { tex: 'pole', x: 200, y: 360, s: 1 },
        { tex: 'pole', x: 520, y: 250, s: 1 },
      ],
      buildings: [
        { tex: 'bldgBarn', x: 430, y: 70, w: 64, h: 48 }, // nhà kho — vào được
        { tex: 'building', x: 80, y: 80, w: 44, h: 64 }, // nhà nông trại đổ
        { tex: 'ruin', x: 300, y: 210, w: 28, h: 22 },
      ],
      doors: [{ x: 448, y: 110, w: 30, h: 16, to: 'indoor', label: 'Vào nhà kho' }],
      loot: [
        { x: 160, y: 330, pool: 'farm' },
        { x: 300, y: 340, pool: 'farm' },
        { x: 520, y: 310, pool: 'farm' },
        { x: 220, y: 260, pool: 'farm' },
        { x: 380, y: 365, pool: 'farm' },
      ],
      spawn: [304, 352],
    },
    indoor: {
      w: 30, h: 20,
      fills: [
        ...roomShell(30, 20),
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
