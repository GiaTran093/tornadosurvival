import Phaser from 'phaser';
import { GAME, ROAD, TUNING } from '../config.ts';
import { ObjectPool } from '../pool/ObjectPool.ts';

type Kind = 'rock' | 'wreck';

/**
 * Spawns rocks and wrecked cars from a fixed pool.
 * Bodies are disabled while parked so Arcade does not simulate them.
 */
export class ObstacleManager {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly pool: ObjectPool<Phaser.Physics.Arcade.Sprite>;
  private readonly cruise = new Map<Phaser.Physics.Arcade.Sprite, number>();
  private spawnIn = 500;

  constructor(scene: Phaser.Scene) {
    this.group = scene.physics.add.group({
      allowGravity: false,
      immovable: false,
    });

    this.pool = new ObjectPool(() => {
      const sprite = scene.physics.add.sprite(-400, -400, 'rock');
      sprite.setScale(3);
      sprite.setDepth(5);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setBounce(0.7, 0.45);
      body.setDrag(70, 10);
      body.setMaxVelocity(240, 560);
      body.enable = false;
      this.group.add(sprite);
      return sprite;
    }, TUNING.obstaclePoolSize);
  }

  update(delta: number, speed: number): void {
    this.spawnIn -= delta;
    if (this.spawnIn <= 0) {
      this.spawnIn = Phaser.Math.Between(720, 1300);
      this.trySpawn(speed);
    }

    const blend = 1 - Math.exp(-3 * (delta / 1000));
    for (const sprite of this.pool.getAll()) {
      if (!sprite.active) {
        continue;
      }
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      const target = this.cruise.get(sprite) ?? speed;
      body.velocity.y = Phaser.Math.Linear(body.velocity.y, target, blend);

      if (sprite.y > GAME.height + 70) {
        this.park(sprite);
      }
    }
  }

  private trySpawn(speed: number): void {
    const x = Phaser.Math.Between(ROAD.left + 36, ROAD.right - 36);
    for (const other of this.pool.getAll()) {
      if (other.active && other.y < 90 && Math.abs(other.x - x) < 58) {
        return;
      }
    }

    const sprite = this.pool.acquire();
    if (!sprite) {
      return;
    }

    const kind: Kind = Math.random() < 0.55 ? 'rock' : 'wreck';
    sprite.setTexture(kind);
    sprite.clearTint();
    const scale = kind === 'rock' ? Phaser.Math.FloatBetween(2.6, 3.7) : 3;
    sprite.setScale(scale);
    sprite.setAngle(kind === 'wreck' ? Phaser.Math.Between(-16, 16) : Phaser.Math.Between(-6, 6));

    const body = sprite.body as Phaser.Physics.Arcade.Body;
    if (kind === 'rock') {
      body.setSize(12, 10);
      body.setOffset(1, 1);
      body.setMass(1.5);
    } else {
      body.setSize(12, 20);
      body.setOffset(2, 2);
      body.setMass(1.05);
    }

    const y = -50;
    body.enable = true;
    body.reset(x, y);
    body.setVelocity(Phaser.Math.Between(-25, 25), speed);
    this.cruise.set(sprite, speed);
  }

  private park(sprite: Phaser.Physics.Arcade.Sprite): void {
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    sprite.setAngle(0);
    sprite.clearTint();
    sprite.setPosition(-400, -400);
    this.cruise.delete(sprite);
    this.pool.release(sprite);
  }
}
