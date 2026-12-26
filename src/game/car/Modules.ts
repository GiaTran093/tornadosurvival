import { TUNING } from '../config.ts';

export type ModuleType = 'engine' | 'wheel' | 'seat' | 'armor' | 'battery';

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
  layout: ['wheel', 'engine', 'wheel', 'wheel', 'seat', 'wheel'],
};

export const MINI_ZONES: MiniZone[] = ['wheelF', 'engine', 'wheelF', 'wheelR', 'cabin', 'wheelR'];

export const MODULE_INFO: Record<ModuleType, { name: string; color: number; desc: string }> = {
  engine: { name: 'Động cơ', color: 0xe07b39, desc: 'Tốc độ tối đa & tăng tốc' },
  wheel: { name: 'Bánh xe', color: 0x4a4f58, desc: 'Khả năng lái, bám đường' },
  seat: { name: 'Ghế ngồi', color: 0x4a7fb5, desc: 'Nội thất 5 chỗ, +phế liệu' },
  armor: { name: 'Giáp xe', color: 0x5d8a4a, desc: 'Giảm sát thương va chạm' },
  battery: { name: 'Ắc quy', color: 0x8a5fb0, desc: 'Cấp điện cho module (+10% chỉ số)' },
};

export const CELL_COLORS: Record<ModuleType, number> = {
  engine: MODULE_INFO.engine.color,
  wheel: MODULE_INFO.wheel.color,
  seat: MODULE_INFO.seat.color,
  armor: MODULE_INFO.armor.color,
  battery: MODULE_INFO.battery.color,
};

export interface CellState {
  type: ModuleType;
  hp: number;
  maxHp: number;
  level: number;
  broken: boolean;
}

export interface CarStats {
  speedMul: number;
  handlingMul: number;
  damageMul: number;
  scrapMul: number;
}

/**
 * The car IS the module grid: every cell is both bodywork and an
 * upgradeable, damageable module. Specs can grow to 20-30 cells later.
 */
export class CarModules {
  readonly cells: CellState[] = [];
  readonly spec: CarSpec;
  scrap: number = TUNING.startScrap;

  constructor(spec: CarSpec = SEDAN_SPEC) {
    this.spec = spec;
    for (const type of spec.layout) {
      this.cells.push({ type, hp: TUNING.cellMaxHp, maxHp: TUNING.cellMaxHp, level: 1, broken: false });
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

  repairCost(index: number): number {
    const cell = this.cells[index];
    if (!cell) {
      return Infinity;
    }
    const missing = cell.maxHp - cell.hp + (cell.broken ? cell.maxHp * 0.5 : 0);
    return Math.ceil(missing * TUNING.repairCostPerHp);
  }

  repair(index: number): boolean {
    const cell = this.cells[index];
    if (!cell || (cell.hp >= cell.maxHp && !cell.broken)) {
      return false;
    }
    const cost = this.repairCost(index);
    if (this.scrap < cost) {
      return false;
    }
    this.scrap -= cost;
    cell.broken = false;
    cell.hp = cell.maxHp;
    return true;
  }

  upgradeCost(index: number): number {
    const cell = this.cells[index];
    if (!cell || cell.broken || cell.level >= TUNING.moduleMaxLevel) {
      return Infinity;
    }
    return 20 * cell.level;
  }

  upgrade(index: number): boolean {
    const cell = this.cells[index];
    const cost = this.upgradeCost(index);
    if (!cell || this.scrap < cost) {
      return false;
    }
    this.scrap -= cost;
    cell.level += 1;
    return true;
  }

  /** Aggregate effect of all intact modules on driving performance. */
  stats(): CarStats {
    let engine = 0;
    let wheel = 0;
    let armor = 0;
    let seats = 0;
    let batteryBroken = false;

    for (const cell of this.cells) {
      if (cell.broken) {
        if (cell.type === 'battery') {
          batteryBroken = true;
        }
        continue;
      }
      switch (cell.type) {
        case 'engine':
          engine += cell.level;
          break;
        case 'wheel':
          wheel += cell.level;
          break;
        case 'armor':
          armor += cell.level;
          break;
        case 'seat':
          seats += 1;
          break;
        case 'battery':
          break;
      }
    }

    let speedMul = 0.7 + 0.12 * engine;
    let handlingMul = 0.65 + 0.09 * wheel;
    let damageMul = 1.1 - 0.07 * armor;
    const scrapMul = 1 + 0.03 * seats;

    if (batteryBroken) {
      speedMul *= 0.9;
      handlingMul *= 0.9;
      damageMul *= 1.1;
    }

    return {
      speedMul: Math.max(0.3, speedMul),
      handlingMul: Math.max(0.4, handlingMul),
      damageMul: Math.max(0.4, damageMul),
      scrapMul,
    };
  }
}
