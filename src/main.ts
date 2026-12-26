import Phaser from 'phaser';
import './style.css';
import { gameConfig } from './game/config.ts';
import { MainScene } from './game/scenes/MainScene.ts';

new Phaser.Game({
  ...gameConfig,
  scene: [MainScene],
});
