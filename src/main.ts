import Phaser from 'phaser';
import './style.css';
import { gameConfig } from './game/config.ts';
import { MainScene } from './game/scenes/MainScene.ts';

const game = new Phaser.Game({
  ...gameConfig,
  scene: [MainScene],
});

// Debug handle for automated checks; harmless in production.
(window as unknown as { __game?: Phaser.Game }).__game = game;
