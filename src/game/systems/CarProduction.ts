import { carModules, inventory } from '../state.ts';

export interface ProductionHooks {
  /** World position of the car for floating "+item" texts. */
  carPos: () => { x: number; y: number };
  floatText: (x: number, y: number, msg: string) => void;
}

const PERIODS = {
  garden: 40,
  stove: 50,
  water: 60,
  solar: 60,
} as const;

/**
 * The self-sustaining vehicle: mounted modules periodically produce
 * survival resources into the bag —
 *   garden planters -> food_can   (each planter = +1 per cycle)
 *   stove cells      -> meal      (consumes 1 energy_cell per meal)
 *   water cells      -> water
 *   solar cells      -> energy_cell
 * Runs in every scene that shows the car (drive + overworld).
 */
export class CarProduction {
  private readonly timers = { garden: 0, stove: 0, water: 0, solar: 0 };
  private readonly hooks: ProductionHooks;

  constructor(hooks: ProductionHooks) {
    this.hooks = hooks;
  }

  update(dt: number): void {
    const mods = carModules;
    const pos = this.hooks.carPos();

    // garden: every planter grows one food_can per cycle
    const planters = mods.planterCount();
    if (planters > 0) {
      this.timers.garden += dt;
      if (this.timers.garden >= PERIODS.garden) {
        this.timers.garden = 0;
        inventory.add('food_can', planters);
        this.hooks.floatText(pos.x, pos.y - 50, `+${planters} đồ hộp (vườn)`);
      }
    } else {
      this.timers.garden = 0;
    }

    // stove: one meal per cycle, needs a charged cell
    if (mods.countType('stove') > 0) {
      this.timers.stove += dt;
      if (this.timers.stove >= PERIODS.stove) {
        this.timers.stove = 0;
        if (inventory.countOf('energy_cell') > 0) {
          inventory.remove('energy_cell', 1);
          inventory.add('meal', 1);
          this.hooks.floatText(pos.x, pos.y - 50, '+1 suất ăn (bếp)');
        }
      }
    } else {
      this.timers.stove = 0;
    }

    // water collector
    const waterCells = mods.countType('water');
    if (waterCells > 0) {
      this.timers.water += dt;
      if (this.timers.water >= PERIODS.water) {
        this.timers.water = 0;
        inventory.add('water', waterCells);
        this.hooks.floatText(pos.x, pos.y - 50, `+${waterCells} nước (lọc)`);
      }
    } else {
      this.timers.water = 0;
    }

    // solar panels charge cells
    const solarCells = mods.countType('solar');
    if (solarCells > 0) {
      this.timers.solar += dt;
      if (this.timers.solar >= PERIODS.solar) {
        this.timers.solar = 0;
        inventory.add('energy_cell', solarCells);
        this.hooks.floatText(pos.x, pos.y - 50, `+${solarCells} pin (mặt trời)`);
      }
    } else {
      this.timers.solar = 0;
    }
  }
}
