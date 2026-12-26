import type { ModuleType } from '../car/Modules.ts';

export type ItemKind = 'part' | 'fuel' | 'food' | 'misc';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  /** For parts: which module cell it installs into, and its quality tier. */
  moduleType?: ModuleType;
  tier?: number;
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
    name: 'Chậu rau',
    kind: 'part',
    moduleType: 'garden',
    tier: 1,
    desc: 'Lắp lên xe để trồng thực phẩm',
    color: 0x4a9e4a,
  },
  planter_big: {
    id: 'planter_big',
    name: 'Chậu rau lớn',
    kind: 'part',
    moduleType: 'garden',
    tier: 2,
    desc: 'Vườn trên xe năng suất cao',
    color: 0x2f7d32,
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
