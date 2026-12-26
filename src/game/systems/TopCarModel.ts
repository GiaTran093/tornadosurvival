import Phaser from 'phaser';
import type { ModuleType } from '../car/Modules.ts';

/** Damage zones on the 'carMini' side-view texture, in texture pixels. */
const ZONES: Record<ModuleType, { x: number; y: number; w: number; h: number }> = {
  engine: { x: 30, y: 7, w: 12, h: 9 },
  wheel: { x: 33, y: 16, w: 10, h: 9 },
  seat: { x: 13, y: 5, w: 17, h: 8 },
  armor: { x: 4, y: 8, w: 36, h: 9 },
  fuel: { x: 15, y: 16, w: 12, h: 7 },
  battery: { x: 27, y: 3, w: 8, h: 5 },
};

/**
 * Top-bar miniature of the car seen from the side. When a module takes
 * damage we erase real pixels inside that module's zone, so dents and
 * missing parts show up on the model exactly where they happened.
 */
export class TopCarModel {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.sprite = scene.add.image(x, y, 'carMini').setScale(1.7).setDepth(21);
    this.texture = scene.textures.get('carMini') as unknown as Phaser.Textures.CanvasTexture;
  }

  /** Erase pixels in a module's zone. 'break' removes a bigger chunk. */
  applyDamage(type: ModuleType, severity: 'hit' | 'break'): void {
    const zone = ZONES[type];
    const ctx = this.texture.context;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const count = severity === 'break' ? 26 : 7;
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
