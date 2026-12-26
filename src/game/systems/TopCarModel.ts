import Phaser from 'phaser';
import type { MiniZone } from '../car/Modules.ts';
import { MINI_ZONES } from '../car/Modules.ts';

/** Damage zones on the 'carMini' side-view texture, in texture pixels. */
const ZONE_RECTS: Record<MiniZone, { x: number; y: number; w: number; h: number }> = {
  wheelF: { x: 31, y: 15, w: 12, h: 10 },
  wheelR: { x: 4, y: 15, w: 11, h: 10 },
  engine: { x: 29, y: 7, w: 12, h: 8 },
  cabin: { x: 12, y: 4, w: 18, h: 9 },
  body: { x: 6, y: 9, w: 34, h: 8 },
};

/**
 * Top-bar miniature of the car seen from the side. When a module cell takes
 * damage we erase real pixels inside that cell's zone, so dents and missing
 * parts show up on the model exactly where they happened.
 */
export class TopCarModel {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.sprite = scene.add.image(x, y, 'carMini').setScale(1.8).setDepth(21);
    this.texture = scene.textures.get('carMini') as unknown as Phaser.Textures.CanvasTexture;
  }

  /** Erase pixels for cell `index`. 'break' removes a bigger chunk. */
  applyDamage(index: number, severity: 'hit' | 'break'): void {
    const zoneKey = MINI_ZONES[index] ?? 'body';
    const zone = ZONE_RECTS[zoneKey];
    const ctx = this.texture.context;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const count = severity === 'break' ? 24 : 6;
    for (let i = 0; i < count; i += 1) {
      const px = zone.x + Math.random() * zone.w;
      const py = zone.y + Math.random() * zone.h;
      const s = Math.random() < 0.35 ? 2 : 1;
      ctx.fillRect(Math.round(px), Math.round(py), s, s);
    }
    ctx.restore();
    this.texture.refresh();
  }
}
