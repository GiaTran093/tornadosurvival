import Phaser from 'phaser';
import { GAME, ROAD, TUNING } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { MODULE_INFO } from '../car/Modules.ts';
import { PlayerCar } from '../objects/PlayerCar.ts';
import { ObstacleManager } from '../systems/ObstacleManager.ts';
import { Pickups } from '../systems/Pickups.ts';
import { RoadScroller } from '../systems/RoadScroller.ts';
import { TopCarModel } from '../systems/TopCarModel.ts';
import { paintTextures } from '../textures.ts';

export class MainScene extends Phaser.Scene {
  private road!: RoadScroller;
  private player!: PlayerCar;
  private obstacles!: ObstacleManager;
  private pickups!: Pickups;
  private rig!: CarRig;
  private topModel!: TopCarModel;
  private distanceText!: Phaser.GameObjects.Text;
  private scrapText!: Phaser.GameObjects.Text;
  private fuelFill!: Phaser.GameObjects.Rectangle;
  private hint!: Phaser.GameObjects.Text;
  private hitUnlockAt = 0;
  private scrapFloat = 0;

  constructor() {
    super('main');
  }

  create(): void {
    paintTextures(this);
    this.road = new RoadScroller(this);
    this.player = new PlayerCar(this, GAME.width / 2, Math.round(GAME.height * 0.78));
    this.obstacles = new ObstacleManager(this, this.road);
    this.pickups = new Pickups(this, this.road);
    this.rig = new CarRig(this, this.player.sprite, () => this.syncHud());
    this.topModel = new TopCarModel(this, GAME.width - 56, 36);

    this.physics.add.collider(this.player.sprite, this.obstacles.group, (carObj, rockObj) => {
      this.onCrash(carObj as Phaser.Physics.Arcade.Sprite, rockObj as Phaser.Physics.Arcade.Sprite);
    });

    // HUD bar
    this.add.rectangle(GAME.width / 2, 30, GAME.width, 58, 0x000000, 0.3).setDepth(19);
    this.distanceText = this.add
      .text(12, 6, '0 m', { fontFamily: 'monospace', fontSize: '16px', color: '#f6f1de' })
      .setDepth(20);
    this.scrapText = this.add
      .text(12, 28, '', { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
      .setDepth(20);
    this.add.rectangle(140, 36, 110, 10, 0x000000, 0.55).setDepth(20);
    this.fuelFill = this.add.rectangle(140, 36, 110, 8, 0x6db7f0).setOrigin(0, 0.5).setDepth(21);

    this.hint = this.add
      .text(GAME.width / 2, GAME.height - 26, 'Chạm và kéo để lái • Chạm vào ô module để sửa/nâng cấp', {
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

    // fuel + scrap trickle
    const bounds = this.road.boundsAtCar(this.player.sprite.y);
    const carCx = this.road.centerAtScreenY(this.player.sprite.y);
    const offroad = Math.abs(this.player.sprite.x - carCx) > ROAD.halfWidth + 8;
    this.rig.modules.drainFuel(dt, stats.fuelDrainMul * (offroad ? TUNING.offroadFuelMul : 1));
    const fuelEmpty = this.rig.modules.fuel <= 0;

    const driveSpeed =
      TUNING.scrollSpeed *
      stats.speedMul *
      (fuelEmpty ? TUNING.emptyFuelSpeedMul : 1) *
      (offroad ? TUNING.offroadSpeedMul : 1);

    this.road.update(delta, driveSpeed);
    this.player.setSteerBounds(bounds.left, bounds.right);
    this.player.setHandlingMul(stats.handlingMul);
    this.player.update(time, delta);
    this.obstacles.update(delta, driveSpeed);
    this.pickups.update(delta, driveSpeed);

    // scrap income scales with distance
    this.scrapFloat += driveSpeed * dt * TUNING.scrapPerMeter * stats.scrapMul;
    const whole = Math.floor(this.scrapFloat);
    if (whole > 0) {
      this.scrapFloat -= whole;
      this.rig.modules.scrap += whole;
    }

    // fuel canister pickup
    const got = this.pickups.collect(this.player.sprite);
    if (got) {
      this.rig.modules.addFuel(TUNING.fuelCanAmount);
      this.floatingText(got.x, got.y, `+${TUNING.fuelCanAmount} xăng`);
    }

    this.rig.modules.fuel = Math.min(this.rig.modules.fuel, stats.fuelMax);
    this.syncHud();
    this.distanceText.setText(`${Math.floor(this.road.distance / 16)} m`);
    this.fuelFill.width = Math.max(0, 110 * (this.rig.modules.fuel / stats.fuelMax));
    this.fuelFill.fillColor = fuelEmpty ? 0xe63946 : this.rig.modules.fuel > 30 ? 0x6db7f0 : 0xf4d35e;
  }

  private syncHud(): void {
    this.scrapText.setText(`Phế liệu: ${this.rig.modules.scrap}`);
  }

  private floatingText(x: number, y: number, text: string): void {
    const t = this.add
      .text(x, y, text, { fontFamily: 'monospace', fontSize: '13px', color: '#7bd88f' })
      .setDepth(25);
    this.tweens.add({
      targets: t,
      y: y - 40,
      alpha: 0,
      duration: 900,
      onComplete: () => t.destroy(),
    });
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

    // --- module damage: impact cell + neighbors take the hit ---
    const stats = this.rig.modules.stats();
    const hx = (car.x + rock.x) / 2;
    const hy = (car.y + rock.y) / 2;
    const hitIndex = this.rig.cellIndexAt(car, hx, hy);
    const hitCells = [hitIndex];
    const col = hitIndex % 6;
    const row = Math.floor(hitIndex / 6);
    if (col > 0) hitCells.push(hitIndex - 1);
    if (col < 5) hitCells.push(hitIndex + 1);
    if (row > 0) hitCells.push(hitIndex - 6);
    if (row < 2) hitCells.push(hitIndex + 6);

    for (const idx of hitCells) {
      const isPrimary = idx === hitIndex;
      const dmg = (isPrimary ? 22 : 10) * stats.damageMul;
      const cell = this.rig.modules.cells[idx];
      const broke = this.rig.modules.damageCell(idx, dmg);
      this.topModel.applyDamage(cell.type, broke ? 'break' : 'hit');
      if (broke) {
        this.floatingText(car.x, car.y - 70, `${MODULE_INFO[cell.type].name} HỎNG!`);
      }
    }
    this.rig.refreshCells();
    this.rig.modules.fuel = Math.max(0, this.rig.modules.fuel - 4);
    this.rig.modules.scrap += TUNING.crashScrap;
    this.syncHud();

    this.time.delayedCall(90, () => {
      car.clearTint();
      if (rock.active) {
        rock.clearTint();
      }
    });
  }
}
