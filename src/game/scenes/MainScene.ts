import Phaser from 'phaser';
import { GAME, TUNING } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { PlayerCar } from '../objects/PlayerCar.ts';
import { RoadScroller } from '../systems/RoadScroller.ts';
import { TopCarModel } from '../systems/TopCarModel.ts';
import { paintTextures } from '../textures.ts';

/**
 * Phase 1 — chill cruise: the car drives itself down an endless curved road
 * through post-climate-change ruins. No hazards, no fuel, no hull — just
 * drive, steer, and tune the 6 module cells on the car.
 */
export class MainScene extends Phaser.Scene {
  private road!: RoadScroller;
  private player!: PlayerCar;
  private rig!: CarRig;
  topModel!: TopCarModel;
  private distanceText!: Phaser.GameObjects.Text;
  private scrapText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private scrapFloat = 0;

  constructor() {
    super('main');
  }

  create(): void {
    paintTextures(this);
    this.road = new RoadScroller(this);
    this.player = new PlayerCar(this, GAME.width / 2, Math.round(GAME.height * 0.78));
    this.rig = new CarRig(this, this.player.sprite, () => this.syncHud());
    this.topModel = new TopCarModel(this, GAME.width - 60, 38);

    // HUD bar
    this.add.rectangle(GAME.width / 2, 28, GAME.width, 56, 0x000000, 0.3).setDepth(19);
    this.distanceText = this.add
      .text(12, 6, '0 m', { fontFamily: 'monospace', fontSize: '16px', color: '#f6f1de' })
      .setDepth(20);
    this.scrapText = this.add
      .text(12, 30, '', { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
      .setDepth(20);
    this.add
      .text(GAME.width / 2 - 20, 32, 'CHILL DRIVE', { fontFamily: 'monospace', fontSize: '11px', color: '#7bd88f' })
      .setDepth(20);

    this.hint = this.add
      .text(GAME.width / 2, GAME.height - 26, 'Chạm và kéo để lái • Chạm vào ô module để nâng cấp', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f6f1de',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    const steer = (pointer: Phaser.Input.Pointer) => {
      if (this.rig.panelOpen) {
        return;
      }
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
      this.rig.syncTo(this.player.sprite);
    });
    this.syncHud();
  }

  update(time: number, delta: number): void {
    const dt = delta / 1000;
    const stats = this.rig.modules.stats();
    const speed = TUNING.scrollSpeed * stats.speedMul;

    this.road.update(delta, speed);
    const bounds = this.road.boundsAtCar(this.player.sprite.y);
    this.player.setSteerBounds(bounds.left, bounds.right);
    this.player.setHandlingMul(stats.handlingMul);
    this.player.update(time, delta);

    // scrap income scales with distance
    this.scrapFloat += speed * dt * TUNING.scrapPerMeter * stats.scrapMul;
    const whole = Math.floor(this.scrapFloat);
    if (whole > 0) {
      this.scrapFloat -= whole;
      this.rig.modules.scrap += whole;
      this.syncHud();
    }

    this.distanceText.setText(`${Math.floor(this.road.distance / 16)} m`);
  }

  private syncHud(): void {
    this.scrapText.setText(`Phế liệu: ${this.rig.modules.scrap}`);
  }
}
