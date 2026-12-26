import { TUNING } from '../config.ts';

export type ModuleType = 'engine' | 'wheel' | 'seat' | 'armor' | 'fuel' | 'battery';

export const GRID_COLS = 6;
export const GRID_ROWS = 3;
export const CELL_COUNT = GRID_COLS * GRID_ROWS;

/** Row 0 = front of car, row 2 = rear. 6 columns across the width. */
export const LAYOUT: ModuleType[] = [
  'wheel', 'battery', 'engine', 'engine', 'armor', 'wheel',
  'armor', 'seat', 'seat', 'seat', 'seat', 'armor',
  'wheel', 'fuel', 'seat', 'seat', 'fuel', 'wheel',
];

export const MODULE_INFO: Record<ModuleType, { name: string; color: number; desc: string }> = {
  engine: { name: 'Động cơ', color: 0xe07b39, desc: 'Tốc độ tối đa & tăng tốc' },
  wheel: { name: 'Bánh xe', color: 0x4a4f58, desc: 'Khả năng lái, bám đường' },
  seat: { name: 'Ghế ngồi', color: 0x4a7fb5, desc: 'Mỗi ghế nguyên vẹn +1% phế liệu' },
  armor: { name: 'Giáp xe', color: 0x5d8a4a, desc: 'Giảm sát thương va chạm' },
  fuel: { name: 'Bình xăng', color: 0xd9b13b, desc: 'Dung tích & tiết kiệm nhiên liệu' },
  battery: { name: 'Ắc quy', color: 0x8a5fb0, desc: 'Cấp điện cho module (+10% chỉ số)' },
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
  fuelMax: number;
  fuelDrainMul: number;
  scrapMul: number;
}

/**
 * The car IS the 6x3 grid: every cell is both bodywork and an upgradeable,
 * damageable module. Later vehicles can ship 20-30 cells with the same rules.
 */
export class CarModules {
  readonly cells: CellState[] = [];
  scrap: number = TUNING.startScrap;
  fuel: number = TUNING.startFuel;

  constructor() {
    for (const type of LAYOUT) {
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
    let fuelCells = 0;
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
        case 'fuel':
          fuelCells += cell.level;
          break;
        case 'seat':
          seats += 1;
          break;
        case 'battery':
          break;
      }
    }

    let speedMul = 0.75 + 0.1 * engine;
    let handlingMul = 0.7 + 0.08 * wheel;
    let damageMul = 1.15 - 0.06 * armor;
    const fuelMax = 80 + 15 * fuelCells;
    const fuelDrainMul = Math.max(0.5, 1 - 0.07 * fuelCells);
    const scrapMul = 1 + 0.012 * seats;

    if (batteryBroken) {
      speedMul *= 0.9;
      handlingMul *= 0.9;
      damageMul *= 1.1;
    }

    return {
      speedMul: Math.max(0.3, speedMul),
      handlingMul: Math.max(0.4, handlingMul),
      damageMul: Math.max(0.4, damageMul),
      fuelMax,
      fuelDrainMul,
      scrapMul,
    };
  }

  addFuel(amount: number): void {
    this.fuel = Math.min(this.stats().fuelMax, this.fuel + amount);
  }

  drainFuel(dtSeconds: number, drainMul: number): void {
    this.fuel = Math.max(0, this.fuel - TUNING.fuelDrainPerSec * drainMul * dtSeconds);
  }
}
