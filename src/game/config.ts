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

export const WORLD = {
  width: 1600,
  height: 1300,
  /** Y below this line is the sealed "interior rooms" strip. */
  interiorWallY: 1100,
} as const;

export const TUNING = {
  scrollSpeed: 120,
  /** Distance (world px) between POI encounters while driving. */
  poiGapMin: 700,
  poiGapMax: 1100,
  poiWarnDistance: 160,
  playerSpeed: 150,
  carMaxSpeed: 240,
  carReverseSpeed: 90,
  carAccel: 220,
  carTurnRate: 2.6,
  fuelMax: 100,
  fuelDrainPerSec: 1.6,
  fuelPerCan: 40,
  fuelPerBottle: 15,
  lootRespawnMs: 45000,
  cellMaxHp: 100,
  moduleMaxLevel: 3,
} as const;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.width,
  height: GAME.height,
  backgroundColor: '#1a2415',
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
