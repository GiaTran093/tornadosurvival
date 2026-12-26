import Phaser from 'phaser';
import { GAME, ROAD, TUNING } from '../config.ts';
import { PlayerCar } from '../objects/PlayerCar.ts';
import { ObstacleManager } from '../systems/ObstacleManager.ts';
import { RoadScroller } from '../systems/RoadScroller.ts';
import { paintTextures } from '../textures.ts';

export class MainScene extends Phaser.Scene {
  private road!: RoadScroller;
  private player!: PlayerCar;
  private obstacles!: ObstacleManager;
  private distanceText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private hitUnlockAt = 0;

  constructor() {
    super('main');
  }

  create(): void {
    paintTextures(this);
    this.road = new RoadScroller(this);
    this.player = new PlayerCar(this, GAME.width / 2, Math.round(GAME.height * 0.76));
    this.obstacles = new ObstacleManager(this);

    const leftWall = this.makeWall(ROAD.left);
    const rightWall = this.makeWall(ROAD.right);
    this.physics.add.collider(this.player.sprite, [leftWall, rightWall]);
    this.physics.add.collider(this.obstacles.group, [leftWall, rightWall]);
    this.physics.add.collider(this.player.sprite, this.obstacles.group, (carObj, rockObj) => {
      this.onCrash(carObj as Phaser.Physics.Arcade.Sprite, rockObj as Phaser.Physics.Arcade.Sprite);
    });

    this.add.rectangle(GAME.width / 2, 16, GAME.width, 32, 0x000000, 0.28).setDepth(19);
    this.distanceText = this.add
      .text(12, 8, '0 m', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f6f1de',
      })
      .setDepth(20);

    this.hint = this.add
      .text(GAME.width / 2, GAME.height - 26, 'Chạm và kéo để lái', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#f6f1de',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    const steer = (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) {
        return;
      }
      this.player.steerTo(pointer.worldX);
      this.hint.setVisible(false);
    };
    this.input.on('pointerdown', steer);
    this.input.on('pointermove', steer);
    this.input.mouse?.disableContextMenu();

    this.physics.world.on('worldstep', () => {
      this.player.syncVisual(this.time.now);
    });
  }

  update(time: number, delta: number): void {
    this.road.update(delta, TUNING.scrollSpeed);
    this.player.update(time, delta);
    this.obstacles.update(delta, TUNING.scrollSpeed);
    this.distanceText.setText(`${Math.floor(this.road.distance / 16)} m`);
  }

  private makeWall(x: number): Phaser.GameObjects.Rectangle {
    const wall = this.add.rectangle(x, GAME.height / 2, 16, GAME.height, 0x000000, 0);
    this.physics.add.existing(wall, true);
    return wall;
  }

  private onCrash(car: Phaser.Physics.Arcade.Sprite, rock: Phaser.Physics.Arcade.Sprite): void {
    const now = this.time.now;
    if (now < this.hitUnlockAt) {
      return;
    }
    this.hitUnlockAt = now + 300;

    const carBody = car.body as Phaser.Physics.Arcade.Body;
    const rockBody = rock.body as Phaser.Physics.Arcade.Body;
    const dir = Math.sign(car.x - rock.x) || 1;

    carBody.velocity.x += dir * 110;
    carBody.velocity.y = Math.min(carBody.velocity.y, -150);
    rockBody.velocity.x -= dir * 70;
    rockBody.velocity.y += 90;

    car.setTint(0xffb4b4);
    rock.setTint(0xfff1c9);
    this.player.stun(now, 230);
    this.cameras.main.shake(140, 0.01);

    this.time.delayedCall(90, () => {
      car.clearTint();
      if (rock.active) {
        rock.clearTint();
      }
    });
  }
}
