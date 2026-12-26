import Phaser from 'phaser';
import { TUNING } from '../config.ts';
import { bodyPartAt, type BodyPart } from './BodyParts.ts';

/** On-foot survivor. Movement vector is fed by the scene each frame. */
export class Player {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private moveX = 0;
  private moveY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.sprite = scene.physics.add.sprite(x, y, 'player');
    this.sprite.setDepth(10);
    this.sprite.setCollideWorldBounds(true);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(16, 23);
    body.setOffset(6, 7);
  }

  setMove(x: number, y: number): void {
    this.moveX = x;
    this.moveY = y;
  }

  update(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(this.moveX * TUNING.playerSpeed, this.moveY * TUNING.playerSpeed);
    if (this.moveX !== 0 || this.moveY !== 0) {
      this.sprite.setFlipX(this.moveX < 0);
    }
  }

  get position(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y };
  }

  /** Which body part a world point hits (for future dismemberment/status FX). */
  partAt(worldX: number, worldY: number): BodyPart | null {
    return bodyPartAt(
      this.sprite.x,
      this.sprite.y,
      this.sprite.scaleX,
      this.sprite.scaleY,
      this.sprite.flipX,
      worldX,
      worldY,
    );
  }
}
