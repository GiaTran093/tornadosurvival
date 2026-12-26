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
  scrollSpeed: 120,
  scrapPerMeter: 0.05,
  cellMaxHp: 100,
  moduleMaxLevel: 3,
  repairCostPerHp: 0.15,
  startScrap: 40,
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
