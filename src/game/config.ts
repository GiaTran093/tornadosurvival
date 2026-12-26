import Phaser from 'phaser';

/** Logical portrait resolution. Phaser.Scale.FIT letterboxes this onto the device. */
export const GAME = {
  width: 360,
  height: 640,
} as const;

export const ROAD = {
  halfWidth: 112,
  shoulder: 26,
} as const;

export const TUNING = {
  scrollSpeed: 150,
  obstaclePoolSize: 12,
  obstacleSpawnMin: 900,
  obstacleSpawnMax: 1600,
  pickupPoolSize: 6,
  pickupSpawnMin: 3500,
  pickupSpawnMax: 6500,
  fuelCanAmount: 30,
  fuelDrainPerSec: 1.1,
  emptyFuelSpeedMul: 0.3,
  offroadSpeedMul: 0.65,
  offroadFuelMul: 1.6,
  scrapPerMeter: 0.02,
  crashScrap: 3,
  cellMaxHp: 100,
  moduleMaxLevel: 3,
  repairCostPerHp: 0.15,
  startScrap: 40,
  startFuel: 100,
} as const;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.width,
  height: GAME.height,
  backgroundColor: '#14331f',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  fps: { target: 60 },
  input: { activePointers: 2 },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME.width,
    height: GAME.height,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  render: {
    antialias: false,
    pixelArt: true,
    roundPixels: true,
  },
};
