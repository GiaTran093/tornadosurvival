import type { ModuleType } from '../car/Modules.ts';

export type ItemKind = 'part' | 'fuel' | 'food' | 'misc' | 'vehicle';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  /** For parts: which module cell it installs into, and its quality tier. */
  moduleType?: ModuleType;
  tier?: number;
  /** 'hang' = gắn được không cần ô (chậu cây nhỏ); 'slot' = cần ô module. */
  mount?: 'hang' | 'slot';
  /** For vehicle items: which CarSpec it switches to. */
  carSpec?: string;
  desc: string;
  color: number;
}

export const ITEMS: Record<string, ItemDef> = {
  fuel_can: {
    id: 'fuel_can',
    name: 'Can xăng',
    kind: 'fuel',
    desc: 'Nhiên liệu cho xe (+' + 40 + ')',
    color: 0xd9b13b,
  },
  fuel_bottle: {
    id: 'fuel_bottle',
    name: 'Chai xăng',
    kind: 'fuel',
    desc: 'Nhiên liệu cho xe (+' + 15 + ')',
    color: 0xb57708,
  },
  food_can: {
    id: 'food_can',
    name: 'Đồ hộp',
    kind: 'food',
    desc: 'Thực phẩm dự trữ',
    color: 0x7bd88f,
  },
  bread: {
    id: 'bread',
    name: 'Bánh mì',
    kind: 'food',
    desc: 'Thực phẩm dự trữ',
    color: 0xe8c37a,
  },
  medkit: {
    id: 'medkit',
    name: 'Túi cứu thương',
    kind: 'misc',
    desc: 'Vật phẩm y tế',
    color: 0xe63946,
  },
  water: {
    id: 'water',
    name: 'Nước uống',
    kind: 'misc',
    desc: 'Giải khát — bấm DÙNG để uống',
    color: 0x4a9ec4,
  },
  energy_cell: {
    id: 'energy_cell',
    name: 'Pin năng lượng',
    kind: 'misc',
    desc: 'Điện tự sản xuất — bếp ga cần pin để nấu',
    color: 0xe8c34a,
  },
  meal: {
    id: 'meal',
    name: 'Suất ăn nóng',
    kind: 'food',
    desc: 'Bữa ăn do bếp ga nấu — no lâu hơn',
    color: 0xd9822b,
  },
  part_engine_1: {
    id: 'part_engine_1',
    name: 'Piston cũ',
    kind: 'part',
    moduleType: 'engine',
    tier: 1,
    desc: 'Linh kiện động cơ cấp 1',
    color: 0xe07b39,
  },
  part_engine_2: {
    id: 'part_engine_2',
    name: 'Turbo cải tiến',
    kind: 'part',
    moduleType: 'engine',
    tier: 2,
    desc: 'Linh kiện động cơ cấp 2',
    color: 0xff9f43,
  },
  part_engine_3: {
    id: 'part_engine_3',
    name: 'Động cơ xe đua',
    kind: 'part',
    moduleType: 'engine',
    tier: 3,
    desc: 'Linh kiện động cơ cấp 3',
    color: 0xffd166,
  },
  part_wheel_2: {
    id: 'part_wheel_2',
    name: 'Lốp địa hình',
    kind: 'part',
    moduleType: 'wheel',
    tier: 2,
    desc: 'Linh kiện bánh xe cấp 2',
    color: 0x4a4f58,
  },
  part_wheel_3: {
    id: 'part_wheel_3',
    name: 'Lốp đua',
    kind: 'part',
    moduleType: 'wheel',
    tier: 3,
    desc: 'Linh kiện bánh xe cấp 3',
    color: 0x57606f,
  },
  part_armor_2: {
    id: 'part_armor_2',
    name: 'Tấm giáp thép',
    kind: 'part',
    moduleType: 'armor',
    tier: 2,
    desc: 'Linh kiện giáp cấp 2',
    color: 0x5d8a4a,
  },
  part_battery_2: {
    id: 'part_battery_2',
    name: 'Ắc quy xe tải',
    kind: 'part',
    moduleType: 'battery',
    tier: 2,
    desc: 'Linh kiện ắc quy cấp 2',
    color: 0x8a5fb0,
  },
  part_seat_2: {
    id: 'part_seat_2',
    name: 'Ghế da cũ',
    kind: 'part',
    moduleType: 'seat',
    tier: 2,
    desc: 'Nội thất nâng cấp',
    color: 0x4a7fb5,
  },
  planter: {
    id: 'planter',
    name: 'Chậu cây nhỏ',
    kind: 'misc',
    mount: 'hang',
    desc: 'Gắn bên hông/cửa xe — +1 thực phẩm mỗi vụ, không cần ô',
    color: 0x4a9e4a,
  },
  planter_big: {
    id: 'planter_big',
    name: 'Thùng xốp trồng rau',
    kind: 'part',
    moduleType: 'garden',
    tier: 2,
    mount: 'slot',
    desc: 'Vườn nhỏ trên xe — cần ô Vườn, năng suất cao',
    color: 0x2f7d32,
  },
  stove_mini: {
    id: 'stove_mini',
    name: 'Bếp ga mini',
    kind: 'part',
    moduleType: 'stove',
    tier: 1,
    mount: 'slot',
    desc: 'Nấu ăn trên xe — cần ô Bếp và 1 pin mỗi mẻ',
    color: 0xd9822b,
  },
  water_kit: {
    id: 'water_kit',
    name: 'Bộ lọc nước',
    kind: 'part',
    moduleType: 'water',
    tier: 1,
    mount: 'slot',
    desc: 'Tự lọc nước uống trên xe — cần ô Lọc nước',
    color: 0x4a9ec4,
  },
  solar_panel: {
    id: 'solar_panel',
    name: 'Pin mặt trời gấp',
    kind: 'part',
    moduleType: 'solar',
    tier: 1,
    mount: 'slot',
    desc: 'Sạc pin trên xe — cần ô Pin mặt trời',
    color: 0xe8c34a,
  },
  car_pickup: {
    id: 'car_pickup',
    name: 'Bán tải bỏ hoang',
    kind: 'vehicle',
    carSpec: 'pickup',
    desc: 'Xe lớn hơn — 8 ô module, có slot lọc nước',
    color: 0x8a6a4a,
  },
  car_van: {
    id: 'car_van',
    name: 'Xe van bỏ hoang',
    kind: 'vehicle',
    carSpec: 'van',
    desc: 'Xe lớn nhất — 12 ô, đủ mọi module tự lực',
    color: 0x5d8a4a,
  },
  jerky: {
    id: 'jerky',
    name: 'Thịt khô',
    kind: 'food',
    desc: 'Thực phẩm dự trữ',
    color: 0xc46a4a,
  },
};

export interface InventoryEntry {
  def: ItemDef;
  count: number;
}

/** Simple item bag: id -> count. */
export class Inventory {
  private readonly entries = new Map<string, InventoryEntry>();

  add(itemId: string, count = 1): void {
    const def = ITEMS[itemId];
    if (!def) {
      return;
    }
    const entry = this.entries.get(itemId);
    if (entry) {
      entry.count += count;
    } else {
      this.entries.set(itemId, { def, count });
    }
  }

  remove(itemId: string, count = 1): boolean {
    const entry = this.entries.get(itemId);
    if (!entry || entry.count < count) {
      return false;
    }
    entry.count -= count;
    if (entry.count <= 0) {
      this.entries.delete(itemId);
    }
    return true;
  }

  countOf(itemId: string): number {
    return this.entries.get(itemId)?.count ?? 0;
  }

  /** Part items matching a module type, for the garage install list. */
  partsFor(moduleType: ModuleType): InventoryEntry[] {
    const out: InventoryEntry[] = [];
    for (const entry of this.entries.values()) {
      if (entry.def.kind === 'part' && entry.def.moduleType === moduleType) {
        out.push(entry);
      }
    }
    return out;
  }

  list(): InventoryEntry[] {
    return [...this.entries.values()];
  }

  get size(): number {
    return this.entries.size;
  }
}
