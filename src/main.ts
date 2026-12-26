import Phaser from 'phaser';
import './style.css';
import { gameConfig } from './game/config.ts';
import { MainScene } from './game/scenes/MainScene.ts';
import { DriveScene } from './game/scenes/DriveScene.ts';
import { PoiScene } from './game/scenes/PoiScene.ts';
import type { PoiId } from './game/world/PoiMaps.ts';

const poiIds: PoiId[] = ['gas', 'supermarket', 'police', 'farm'];

const game = new Phaser.Game({
  ...gameConfig,
  scene: [DriveScene, MainScene, ...poiIds.map((id) => new PoiScene(id, id))],
});

// Debug handle for automated checks; harmless in production.
(window as unknown as { __game?: Phaser.Game }).__game = game;
