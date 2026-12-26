import Phaser from 'phaser';
import { TUNING } from '../config.ts';
import type { CarStats } from '../car/Modules.ts';

/**
 * Drivable top-down car. Arcade physics body; scene feeds throttle/steer
 * each frame and a stats provider (module grid) scales performance.
 */
export class DrivableCar {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  fuel: number = TUNING.fuelMax;
  driving = false;

  private speed = 0;
  private readonly statsProvider: () => CarStats;

  constructor(scene: Phaser.Scene, x: number, y: number, statsProvider: () => CarStats) {
    this.statsProvider = statsProvider;
    this.sprite = scene.physics.add.sprite(x, y, 'carTop');
    this.sprite.setDepth(6);
    this.sprite.setScale(1.6);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(30, 52);
    body.setOffset(19, 10);
  }

  get maxFuel(): number {
    return TUNING.fuelMax;
  }

  addFuel(amount: number): void {
    this.fuel = Math.min(TUNING.fuelMax, this.fuel + amount);
  }

  /** throttle: -1..1, steer: -1..1 */
  drive(throttle: number, steer: number, dt: number): void {
    const stats = this.statsProvider();
    const maxSpeed = TUNING.carMaxSpeed * stats.speedMul;
    const accel = TUNING.carAccel * stats.speedMul;
    const canMove = this.fuel > 0;

    if (throttle > 0 && canMove) {
      this.speed = Math.min(maxSpeed, this.speed + accel * dt);
    } else if (throttle < 0 && canMove) {
      this.speed = Math.max(-TUNING.carReverseSpeed, this.speed - accel * 0.7 * dt);
    } else {
      // coast to stop
      const drag = 1.6 * dt;
      this.speed = Math.abs(this.speed) <= drag ? 0 : this.speed - Math.sign(this.speed) * drag;
    }

    if (Math.abs(this.speed) > 1) {
      const dir = this.speed >= 0 ? 1 : -1;
      const turnAuthority = Phaser.Math.Clamp(Math.abs(this.speed) / 60, 0, 1);
      this.sprite.angle += steer * TUNING.carTurnRate * stats.handlingMul * turnAuthority * dir * dt * 60 * 0.016;
    }

    const rad = Phaser.Math.DegToRad(this.sprite.angle - 90);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(rad) * this.speed, Math.sin(rad) * this.speed);

    if (throttle !== 0 && canMove) {
      this.fuel = Math.max(0, this.fuel - TUNING.fuelDrainPerSec * dt * Math.abs(throttle));
    }
  }

  park(): void {
    this.driving = false;
    this.speed = 0;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
  }

  get speedNow(): number {
    return this.speed;
  }
}
