import Phaser from 'phaser';

const SCALE = 2.8;

export class PlayerCar {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly shadow: Phaser.GameObjects.Rectangle;
  private readonly anchorY: number;
  private targetX: number;
  private minX = 40;
  private maxX = 320;
  private handlingMul = 1;
  private stunUntil = 0;
  private bob = 0;
  private wasAirborne = false;
  private landingPending = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.anchorY = y;
    this.targetX = x;

    this.shadow = scene.add.rectangle(x, y + 62, 56, 7, 0x000000, 0.4);
    this.shadow.setDepth(8);

    this.sprite = scene.physics.add.sprite(x, y, 'carTop');
    this.sprite.setScale(SCALE);
    this.sprite.setDepth(10);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setBounce(0.35);
    body.setDrag(40, 20);
    body.setMaxVelocity(340, 460);
    body.setSize(20, 38);
    body.setOffset(3, 3);
    body.setMass(2.6);
  }

  steerTo(x: number): void {
    this.targetX = Phaser.Math.Clamp(x, this.minX, this.maxX);
  }

  setSteerBounds(minX: number, maxX: number): void {
    this.minX = minX;
    this.maxX = maxX;
  }

  setHandlingMul(mul: number): void {
    this.handlingMul = mul;
  }

  stun(now: number, ms: number): void {
    this.stunUntil = now + ms;
  }

  update(now: number, delta: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (now < this.stunUntil) {
      return;
    }

    const dt = delta / 1000;
    const dx = this.targetX - this.sprite.x;
    const desiredVx = Phaser.Math.Clamp(dx * 9 * this.handlingMul, -320 * this.handlingMul, 320 * this.handlingMul);
    body.velocity.x = Phaser.Math.Linear(body.velocity.x, desiredVx, 1 - Math.exp(-14 * dt));

    const dy = this.anchorY - this.sprite.y;
    const desiredVy = Phaser.Math.Clamp(dy * 7, -280, 380);
    body.velocity.y = Phaser.Math.Linear(body.velocity.y, desiredVy, 1 - Math.exp(-8 * dt));
  }

  /** Called after the physics step so the knockback is visible before we tilt the sprite. */
  syncVisual(now: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const amp = 1.1 + Math.min(0.8, Math.abs(body.velocity.x) / 260);
    const nextBob = Math.sin(now * 0.046) * amp;
    this.sprite.y += nextBob - this.bob;
    this.bob = nextBob;

    const minY = this.anchorY - 72;
    const maxY = this.anchorY + 36;
    if (this.sprite.y < minY) {
      this.sprite.y = minY;
      body.velocity.y = Math.max(0, body.velocity.y);
    } else if (this.sprite.y > maxY) {
      this.sprite.y = maxY;
      body.velocity.y = Math.min(0, body.velocity.y);
    }

    const vy = body.velocity.y;
    if (vy < -210) {
      this.wasAirborne = true;
    } else if (this.wasAirborne && vy > 60 && this.sprite.y > this.anchorY - 14) {
      this.wasAirborne = false;
      this.landingPending = true;
    }

    const tilt = Phaser.Math.Clamp(body.velocity.x / 320, -1, 1) * 10;
    this.sprite.setAngle(tilt);
    this.shadow.setPosition(this.sprite.x, this.anchorY + 62);
  }

  /** True once after a hard landing following a big upward knockback. */
  consumeLanding(): boolean {
    const pending = this.landingPending;
    this.landingPending = false;
    return pending;
  }
}
