import Phaser from 'phaser';

/** Logical portrait resolution. Phaser.Scale.FIT letterboxes this onto the device. */
export const GAME = {
  width: 360,
  height: 640,
} as const;

export const ROAD = {
  left: 48,
  right: 312,
  width: 264,
} as const;

export const TUNING = {
  scrollSpeed: 240,
  obstaclePoolSize: 12,
  laneMarkCount: 8,
  laneMarkSpacing: 112,
  shoulderPostCount: 6,
  shoulderPostSpacing: 140,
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
