import Phaser from 'phaser';
import { GAME, ROAD, TUNING } from '../config.ts';
import { ObjectPool } from '../pool/ObjectPool.ts';
import type { RoadScroller } from './RoadScroller.ts';

/** Fuel canisters scattered on the road; driving over one refuels the tank. */
export class Pickups {
  private readonly pool: ObjectPool<Phaser.Physics.Arcade.Sprite>;
  private spawnIn = 2500;

  private readonly road: RoadScroller;

  constructor(scene: Phaser.Scene, road: RoadScroller) {
    this.road = road;
    this.pool = new ObjectPool(() => {
      const sprite = scene.physics.add.sprite(-400, -400, 'canister');
      sprite.setScale(2.4);
      sprite.setDepth(4);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setEnable(false);
      return sprite;
    }, TUNING.pickupPoolSize);
  }

  update(delta: number, speed: number): void {
    this.spawnIn -= delta;
    if (this.spawnIn <= 0) {
      this.spawnIn = Phaser.Math.Between(TUNING.pickupSpawnMin, TUNING.pickupSpawnMax);
      this.trySpawn(speed);
    }

    const blend = 1 - Math.exp(-3 * (delta / 1000));
    for (const sprite of this.pool.getAll()) {
      if (!sprite.active) {
        continue;
      }
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      // canisters drift with the road curve
      const laneX = this.road.centerAtScreenY(sprite.y);
      body.velocity.x = Phaser.Math.Linear(body.velocity.x, (laneX - sprite.x) * 3, blend);
      body.velocity.y = Phaser.Math.Linear(body.velocity.y, speed, blend);
      if (sprite.y > GAME.height + 40) {
        body.setVelocity(0, 0);
        body.enable = false;
        sprite.setPosition(-400, -400);
        this.pool.release(sprite);
      }
    }
  }

  private trySpawn(speed: number): void {
    const sprite = this.pool.acquire();
    if (!sprite) {
      return;
    }
    const cx = this.road.centerAtDepth(this.road.distance + GAME.height + 60);
    const x = Phaser.Math.Clamp(
      cx + Phaser.Math.Between(-(ROAD.halfWidth - 40), ROAD.halfWidth - 40),
      30,
      GAME.width - 30,
    );
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(x, -40);
    body.setVelocity(0, speed);
  }

  /** Returns world position of a collected canister, or null. */
  collect(car: Phaser.Physics.Arcade.Sprite): Phaser.Math.Vector2 | null {
    for (const sprite of this.pool.getAll()) {
      if (!sprite.active) {
        continue;
      }
      const dx = sprite.x - car.x;
      const dy = sprite.y - car.y;
      if (dx * dx + dy * dy < 34 * 34) {
        const pos = new Phaser.Math.Vector2(sprite.x, sprite.y);
        const body = sprite.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0, 0);
        body.enable = false;
        sprite.setPosition(-400, -400);
        this.pool.release(sprite);
        return pos;
      }
    }
    return null;
  }
}
