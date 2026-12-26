import { TUNING } from '../config.ts';

export type ModuleType = 'engine' | 'wheel' | 'seat' | 'armor' | 'battery' | 'garden';

export interface CarSpec {
  name: string;
  cols: number;
  rows: number;
  /** Row 0 = front of car. Length must equal cols*rows. */
  layout: ModuleType[];
}

/** Zone hint on the 'carMini' side-view texture for precise damage display. */
export type MiniZone = 'wheelF' | 'wheelR' | 'engine' | 'cabin' | 'body';

/** Starter car: small 5-seat sedan, 3x2 = 6 module cells. */
export const SEDAN_SPEC: CarSpec = {
  name: 'Sedan nhỏ',
  cols: 3,
  rows: 2,
  layout: ['wheel', 'engine', 'wheel', 'wheel', 'garden', 'wheel'],
};

export const MINI_ZONES: MiniZone[] = ['wheelF', 'engine', 'wheelF', 'wheelR', 'cabin', 'wheelR'];

export const MODULE_INFO: Record<ModuleType, { name: string; color: number; desc: string }> = {
  engine: { name: 'Động cơ', color: 0xe07b39, desc: 'Tốc độ tối đa & tăng tốc' },
  wheel: { name: 'Bánh xe', color: 0x4a4f58, desc: 'Khả năng lái, bám đường' },
  seat: { name: 'Ghế ngồi', color: 0x4a7fb5, desc: 'Nội thất, +điểm sinh tồn' },
  armor: { name: 'Giáp xe', color: 0x5d8a4a, desc: 'Giảm sát thương va chạm' },
  battery: { name: 'Ắc quy', color: 0x8a5fb0, desc: 'Cấp điện cho module (+10% chỉ số)' },
  garden: { name: 'Vườn xe', color: 0x4a9e4a, desc: 'Chậu rau tự trồng thực phẩm — mỗi chậu +1 đồ hộp/vụ' },
};

export const CELL_COLORS: Record<ModuleType, number> = {
  engine: MODULE_INFO.engine.color,
  wheel: MODULE_INFO.wheel.color,
  seat: MODULE_INFO.seat.color,
  armor: MODULE_INFO.armor.color,
  battery: MODULE_INFO.battery.color,
  garden: MODULE_INFO.garden.color,
};

export interface CellState {
  type: ModuleType;
  hp: number;
  maxHp: number;
  /** Parts found in the world raise this tier (1..moduleMaxLevel). */
  level: number;
  broken: boolean;
  /** Garden cells only: number of planters mounted (each grows food). */
  planters: number;
}

/** Max planters a single garden cell can hold. */
export const GARDEN_MAX_PLANTERS = 4;

export interface CarStats {
  speedMul: number;
  handlingMul: number;
  damageMul: number;
  survivalMul: number;
}

/**
 * The car IS the module grid: every cell is both bodywork and an
 * upgradeable module. Parts looted in the world are installed here at
 * the garage — no scrap currency, items are the progression.
 */
export class CarModules {
  readonly cells: CellState[] = [];
  readonly spec: CarSpec;

  constructor(spec: CarSpec = SEDAN_SPEC) {
    this.spec = spec;
    for (const type of spec.layout) {
      this.cells.push({
        type,
        hp: TUNING.cellMaxHp,
        maxHp: TUNING.cellMaxHp,
        level: 1,
        broken: false,
        planters: type === 'garden' ? 1 : 0,
      });
    }
  }

  /** Damage one cell. Returns true when it just broke. */
  damageCell(index: number, amount: number): boolean {
    const cell = this.cells[index];
    if (!cell || cell.broken) {
      return false;
    }
    cell.hp = Math.max(0, cell.hp - amount);
    if (cell.hp <= 0) {
      cell.broken = true;
      return true;
    }
    return false;
  }

  repair(index: number): void {
    const cell = this.cells[index];
    if (cell) {
      cell.broken = false;
      cell.hp = cell.maxHp;
    }
  }

  /**
   * Install a looted part into a cell. `tier` is the part's quality.
   * Garden cells don't level up — each planter item mounts +1 luống
   * (planter_big mounts +2), expanding the car's self-sustaining garden.
   */
  installPart(index: number, tier: number): number | null {
    const cell = this.cells[index];
    if (!cell) {
      return null;
    }
    const prev = cell.type === 'garden' ? cell.planters : cell.level;
    if (cell.type === 'garden') {
      cell.planters = Math.min(GARDEN_MAX_PLANTERS, cell.planters + (tier >= 2 ? 2 : 1));
      cell.level = Math.max(cell.level, Math.min(tier, TUNING.moduleMaxLevel));
    } else {
      cell.level = Math.max(cell.level, Math.min(tier, TUNING.moduleMaxLevel));
    }
    cell.broken = false;
    cell.hp = cell.maxHp;
    return prev;
  }

  /** Total mounted planters across all intact garden cells. */
  planterCount(): number {
    let n = 0;
    for (const cell of this.cells) {
      if (cell.type === 'garden' && !cell.broken) {
        n += cell.planters;
      }
    }
    return n;
  }

  /** Aggregate effect of all intact modules on driving performance. */
  stats(override?: { index: number; level: number }): CarStats {
    let engine = 0;
    let wheel = 0;
    let armor = 0;
    let seats = 0;
    let planters = 0;
    let batteryBroken = false;

    for (let i = 0; i < this.cells.length; i += 1) {
      const cell = this.cells[i];
      const level = override && override.index === i ? override.level : cell.level;
      const broken = override && override.index === i ? false : cell.broken;
      if (broken) {
        if (cell.type === 'battery') {
          batteryBroken = true;
        }
        continue;
      }
      switch (cell.type) {
        case 'engine':
          engine += level;
          break;
        case 'wheel':
          wheel += level;
          break;
        case 'armor':
          armor += level;
          break;
        case 'seat':
          seats += 1;
          break;
        case 'garden':
          planters += cell.planters;
          break;
        case 'battery':
          break;
      }
    }

    let speedMul = 0.7 + 0.12 * engine;
    let handlingMul = 0.65 + 0.09 * wheel;
    let damageMul = 1.1 - 0.07 * armor;
    const survivalMul = 1 + 0.05 * seats + 0.03 * planters;

    if (batteryBroken) {
      speedMul *= 0.9;
      handlingMul *= 0.9;
      damageMul *= 1.1;
    }

    return {
      speedMul: Math.max(0.3, speedMul),
      handlingMul: Math.max(0.4, handlingMul),
      damageMul: Math.max(0.4, damageMul),
      survivalMul,
    };
  }
}
