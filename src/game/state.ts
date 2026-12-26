import { CarModules } from './car/Modules.ts';
import { Inventory } from './items/Items.ts';

/**
 * Cross-scene persistent state. Phaser scenes restart on every map
 * transition, so anything that must survive (bag, car modules, fuel)
 * lives here as module singletons.
 */
export const inventory = new Inventory();

/**
 * The player's current car. `let` + setter because swapping to a bigger
 * wreck (pickup/van item) replaces the whole module grid — scenes read
 * the live binding at create() time.
 */
export let carModules = new CarModules();

export function setCarModules(next: CarModules): void {
  carModules = next;
}

export const worldState = {
  fuel: 100,
  /** Where a POI exit should return the player: overworld or driving. */
  returnTo: 'main' as 'main' | 'drive',
};
