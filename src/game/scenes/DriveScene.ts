import Phaser from 'phaser';
import { GAME, TUNING } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { CAR_SPECS, MODULE_INFO } from '../car/Modules.ts';
import { CarModules } from '../car/Modules.ts';
import { PlayerCar } from '../objects/PlayerCar.ts';
import { RoadScroller } from '../systems/RoadScroller.ts';
import { TopCarModel } from '../systems/TopCarModel.ts';
import { CarProduction } from '../systems/CarProduction.ts';
import { paintTextures } from '../textures.ts';
import { inventory, setCarModules, worldState } from '../state.ts';
import { GaragePanel } from '../ui/Panels.ts';

const POI_NAMES = ['Trạm xăng', 'Siêu thị', 'Đồn cảnh sát', 'Trang trại'];
const POI_TEX = ['bldgGas', 'bldgShop', 'bldgPolice', 'bldgBarn'];
const POI_SCENES = ['gas', 'supermarket', 'police', 'farm'];

/**
 * Phase 1 driving layer: the car cruises an endless ruined highway
 * hands-free — it steers itself along the road centre while the player
 * manages the module grid (click a cell to open the garage panel,
 * hover for info). Every so often a Point of Interest appears ahead.
 */
export class DriveScene extends Phaser.Scene {
  private road!: RoadScroller;
  private player!: PlayerCar;
  private rig!: CarRig;
  private garage!: GaragePanel;
  private production!: CarProduction;
  topModel!: TopCarModel;
  private distanceText!: Phaser.GameObjects.Text;
  private cellInfo!: Phaser.GameObjects.Text;
  private poiMarker: Phaser.GameObjects.Image | null = null;
  private poiLabel: Phaser.GameObjects.Text | null = null;

  private nextPoiDistance = 500;
  private poiDistance = -1;
  private poiIndex = 0;
  private promptOpen = false;

  constructor() {
    super('drive');
  }

  create(): void {
    paintTextures(this);
    this.road = new RoadScroller(this);
    this.player = new PlayerCar(this, GAME.width / 2, Math.round(GAME.height * 0.78));
    this.rig = new CarRig(this, this.player.sprite, () => this.onCellTap(), undefined, (i) => this.onCellHover(i));
    this.garage = new GaragePanel(this, this.rig, inventory, () => this.refreshCar(), (spec) => this.changeVehicle(spec));
    this.production = new CarProduction({
      carPos: () => ({ x: this.player.sprite.x, y: this.player.sprite.y - 70 }),
      floatText: (x, y, msg) => this.floatText(x, y, msg),
    });
    this.topModel = new TopCarModel(this, GAME.width - 60, 38);

    // HUD
    this.add.rectangle(GAME.width / 2, 28, GAME.width, 56, 0x000000, 0.3).setDepth(19);
    this.distanceText = this.add
      .text(12, 6, '0 m', { fontFamily: 'monospace', fontSize: '16px', color: '#f6f1de' })
      .setDepth(20);
    this.add
      .text(GAME.width / 2 - 30, 32, 'HÀNH TRÌNH', { fontFamily: 'monospace', fontSize: '11px', color: '#7bd88f' })
      .setDepth(20);

    this.add
      .text(GAME.width / 2, GAME.height - 20, 'Xe tự lái • Click ô module để nâng cấp • rê chuột để xem thông tin', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f6f1de',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.cellInfo = this.add
      .text(10, GAME.height - 96, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f6f1de',
        backgroundColor: '#000000aa',
        padding: { x: 5, y: 3 },
      })
      .setDepth(20)
      .setVisible(false);

    this.physics.world.on('worldstep', () => {
      this.player.syncVisual(this.time.now);
      this.rig.syncTo(this.player.sprite);
    });
  }

  private onCellTap(): void {
    if (this.promptOpen) {
      return;
    }
    this.garage.show();
  }

  private onCellHover(index: number | null): void {
    if (index === null || this.garage.isVisible) {
      this.cellInfo.setVisible(false);
      return;
    }
    const cell = this.rig.modules.cells[index];
    if (!cell) {
      this.cellInfo.setVisible(false);
      return;
    }
    const info = MODULE_INFO[cell.type];
    const stat =
      cell.type === 'garden'
        ? `×${cell.planters} chậu — +${cell.planters} thực phẩm/vụ`
        : `Lv${cell.level} — HP ${cell.hp}/${cell.maxHp}${cell.broken ? ' (HỎNG)' : ''}`;
    this.cellInfo.setText(`${info.name}\n${info.desc}\n${stat}`);
    this.cellInfo.setVisible(true);
  }

  private changeVehicle(carSpec: string): void {
    const spec = CAR_SPECS[carSpec];
    if (!spec) {
      return;
    }
    setCarModules(new CarModules(spec));
    this.scene.restart();
  }

  private refreshCar(): void {
    this.rig.refreshCells();
  }

  private floatText(x: number, y: number, msg: string): void {
    const t = this.add
      .text(x, y, msg, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
      .setOrigin(0.5)
      .setDepth(25);
    this.tweens.add({ targets: t, y: y - 24, alpha: 0, duration: 1400, onComplete: () => t.destroy() });
  }

  update(time: number, delta: number): void {
    const stats = this.rig.modules.stats();
    const speed = TUNING.scrollSpeed * stats.speedMul;
    const dt = delta / 1000;

    this.road.update(delta, speed);
    const bounds = this.road.boundsAtCar(this.player.sprite.y);
    this.player.setSteerBounds(bounds.left, bounds.right);
    this.player.setHandlingMul(stats.handlingMul);
    // hands-free driving: steer toward the road centre every frame
    this.player.steerTo((bounds.left + bounds.right) / 2);
    this.player.update(time, delta);
    this.rig.refreshCells();
    this.production.update(dt);

    this.distanceText.setText(`${Math.floor(this.road.distance / 16)} m`);
    this.updatePoi();
  }

  private updatePoi(): void {
    const d = this.road.distance;

    // spawn marker when approaching
    if (this.poiDistance < 0 && d >= this.nextPoiDistance - TUNING.poiWarnDistance) {
      this.poiDistance = this.nextPoiDistance;
      this.poiIndex = Math.floor(Math.random() * POI_NAMES.length);
      const tex = POI_TEX[this.poiIndex];
      const bounds = this.road.boundsAtCar(this.player.sprite.y);
      this.poiMarker = this.add.image(bounds.right + 34, this.player.sprite.y - 140, tex).setDepth(2).setScale(0.8);
      this.poiLabel = this.add
        .text(bounds.right + 34, this.player.sprite.y - 168, POI_NAMES[this.poiIndex], {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f6f1de',
          backgroundColor: '#000000aa',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(21);
    }

    // marker scrolls toward the car as we approach
    if (this.poiMarker && this.poiDistance > 0) {
      const remaining = this.poiDistance - d;
      const screenY = this.player.sprite.y - 140 - remaining * 0.55;
      this.poiMarker.setY(screenY);
      this.poiLabel?.setY(screenY - 28);
      if (remaining <= 0) {
        this.openPrompt();
      }
    }
  }

  private openPrompt(): void {
    if (this.promptOpen) {
      return;
    }
    this.promptOpen = true;
    const name = POI_NAMES[this.poiIndex];

    const shade = this.add.rectangle(GAME.width / 2, GAME.height / 2, GAME.width, GAME.height, 0x000000, 0.35).setDepth(30);
    const panel = this.add.container(GAME.width / 2, GAME.height * 0.62).setDepth(31);
    const box = this.add.rectangle(0, 0, 300, 130, 0x10131a, 0.95).setStrokeStyle(2, 0x8a8f98);
    const title = this.add.text(0, -44, `PHÁT HIỆN: ${name.toUpperCase()}`, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4d35e',
    }).setOrigin(0.5);
    const sub = this.add.text(0, -18, 'Dừng lại khám phá hay đi tiếp?', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#9aa0a6',
    }).setOrigin(0.5);

    const exploreBtn = this.makeChoice(0, 26, 'KHÁM PHÁ', 0x5d8a4a, () => {
      this.cleanupPoi();
      worldState.returnTo = 'drive';
      this.scene.start(POI_SCENES[this.poiIndex]);
    });
    const skipBtn = this.makeChoice(0, 62, 'ĐI TIẾP', 0x4a4f58, () => {
      this.cleanupPoi();
      this.nextPoiDistance = this.road.distance + Phaser.Math.Between(TUNING.poiGapMin, TUNING.poiGapMax);
    });

    panel.add([box, title, sub, exploreBtn, skipBtn]);
    shade.setInteractive();
    this.add.existing(panel);
    this.tweens.add({ targets: panel, scale: { from: 0.8, to: 1 }, duration: 200 });
  }

  private makeChoice(x: number, y: number, label: string, color: number, onTap: () => void): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(x, y, 220, 28, color).setStrokeStyle(1, 0xf6f1de);
    const text = this.add.text(x, y, label, { fontFamily: 'monospace', fontSize: '13px', color: '#f6f1de' }).setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      onTap();
    });
    return this.add.container(0, 0, [bg, text]);
  }

  private cleanupPoi(): void {
    this.promptOpen = false;
    this.poiDistance = -1;
    this.poiMarker?.destroy();
    this.poiMarker = null;
    this.poiLabel?.destroy();
    this.poiLabel = null;
    // remove prompt UI (last two depth-30/31 objects)
    this.children.list
      .filter((o) => (o as Phaser.GameObjects.Rectangle).depth === 30 || (o as Phaser.GameObjects.Container).depth === 31)
      .forEach((o) => o.destroy());
  }
}
