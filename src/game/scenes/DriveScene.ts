import Phaser from 'phaser';
import { GAME, TUNING } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { PlayerCar } from '../objects/PlayerCar.ts';
import { RoadScroller } from '../systems/RoadScroller.ts';
import { TopCarModel } from '../systems/TopCarModel.ts';
import { paintTextures } from '../textures.ts';
import { worldState } from '../state.ts';

const POI_NAMES = ['Trạm xăng', 'Siêu thị', 'Đồn cảnh sát', 'Trang trại'];
const POI_TEX = ['bldgGas', 'bldgShop', 'bldgPolice', 'bldgBarn'];
const POI_SCENES = ['gas', 'supermarket', 'police', 'farm'];

/**
 * Phase 1 driving layer: the car cruises an endless ruined highway.
 * Every so often a Point of Interest appears ahead — the player can
 * keep driving or disembark into the Phase 2 exploration map ('main').
 */
export class DriveScene extends Phaser.Scene {
  private road!: RoadScroller;
  private player!: PlayerCar;
  private rig!: CarRig;
  topModel!: TopCarModel;
  private distanceText!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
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
    this.rig = new CarRig(this, this.player.sprite, () => this.onCellTap());
    this.topModel = new TopCarModel(this, GAME.width - 60, 38);

    // HUD
    this.add.rectangle(GAME.width / 2, 28, GAME.width, 56, 0x000000, 0.3).setDepth(19);
    this.distanceText = this.add
      .text(12, 6, '0 m', { fontFamily: 'monospace', fontSize: '16px', color: '#f6f1de' })
      .setDepth(20);
    this.add
      .text(GAME.width / 2 - 30, 32, 'HÀNH TRÌNH', { fontFamily: 'monospace', fontSize: '11px', color: '#7bd88f' })
      .setDepth(20);

    this.hint = this.add
      .text(GAME.width / 2, GAME.height - 26, 'Chạm và kéo để lái • Ô module chỉ xem — lắp đồ ở nhà', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f6f1de',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    const steer = (pointer: Phaser.Input.Pointer) => {
      if (this.promptOpen) {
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
  }

  private onCellTap(): void {
    this.floatText('Lắp/nâng cấp module ở nhà (Phase 2)');
  }

  private floatText(msg: string): void {
    const t = this.add
      .text(GAME.width / 2, GAME.height - 70, msg, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
      .setOrigin(0.5)
      .setDepth(25);
    this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 1400, onComplete: () => t.destroy() });
  }

  update(time: number, delta: number): void {
    const stats = this.rig.modules.stats();
    const speed = TUNING.scrollSpeed * stats.speedMul;

    this.road.update(delta, speed);
    const bounds = this.road.boundsAtCar(this.player.sprite.y);
    this.player.setSteerBounds(bounds.left, bounds.right);
    this.player.setHandlingMul(stats.handlingMul);
    this.player.update(time, delta);
    this.rig.refreshCells();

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
