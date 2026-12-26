import Phaser from 'phaser';
import { GAME, TUNING, WORLD } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { CAR_SPECS, MODULE_INFO } from '../car/Modules.ts';
import { CarModules } from '../car/Modules.ts';
import { DrivableCar } from '../objects/Car.ts';
import { Player } from '../objects/Player.ts';
import { WorldMap, LOOT_POOLS, type WorldData } from '../world/WorldMap.ts';
import { ITEMS } from '../items/Items.ts';
import { inventory, carModules, setCarModules, worldState } from '../state.ts';
import { InventoryPanel, GaragePanel, showLootPrompt, installCompareLines } from '../ui/Panels.ts';
import { TopCarModel } from '../systems/TopCarModel.ts';
import { CarProduction } from '../systems/CarProduction.ts';
import { paintTextures } from '../textures.ts';

/**
 * Phase 2 — top-down survival RPG: explore abandoned POIs (farm,
 * supermarket, gas station, police station) on foot, loot fuel / food /
 * parts, then install parts into the car's 6 module cells at the garage.
 * The car can be driven on the roads; fuel drains while throttling.
 */
export class MainScene extends Phaser.Scene {
  private world!: WorldData;
  private player!: Player;
  private car!: DrivableCar;
  private rig!: CarRig;
  private invPanel!: InventoryPanel;
  private garage!: GaragePanel;
  topModel!: TopCarModel;

  private mode: 'foot' | 'drive' = 'foot';
  private keys!: { [k: string]: Phaser.Input.Keyboard.Key };

  private fuelFill!: Phaser.GameObjects.Rectangle;
  private fuelText!: Phaser.GameObjects.Text;
  zoneLabel!: Phaser.GameObjects.Text;
  private interactBtn!: Phaser.GameObjects.Container;
  private garageBtn!: Phaser.GameObjects.Container;
  private joyVector = { x: 0, y: 0 };
  private lootPrompt: Phaser.GameObjects.Container | null = null;
  private production!: CarProduction;
  private cellInfo!: Phaser.GameObjects.Text;

  constructor() {
    super('main');
  }

  create(data?: { px?: number; py?: number }): void {
    paintTextures(this);
    this.world = WorldMap.build(this);

    const spawnX = data?.px ?? this.world.playerSpawnX;
    const spawnY = data?.py ?? this.world.playerSpawnY;
    this.player = new Player(this, spawnX, spawnY);
    this.car = new DrivableCar(this, this.world.carSpawnX, this.world.carSpawnY, () => this.rig.modules.stats());
    this.car.fuel = worldState.fuel;
    this.events.once('shutdown', () => {
      worldState.fuel = this.car.fuel;
    });
    this.rig = new CarRig(this, this.car.sprite, (i) => this.onCellTap(i), carModules, (i) => this.onCellHover(i));
    this.topModel = new TopCarModel(this, GAME.width - 46, 40);
    this.production = new CarProduction({
      carPos: () => ({ x: this.car.sprite.x, y: this.car.sprite.y - 50 }),
      floatText: (x, y, msg) => this.floatText(x, y, msg),
    });

    this.physics.add.collider(this.player.sprite, this.world.colliders);
    this.physics.add.collider(this.car.sprite, this.world.colliders);
    // IMPORTANT: default arcade bounds = screen size; must cover the whole map
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height);

    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);

    // HUD
    this.add.rectangle(GAME.width / 2, 22, GAME.width, 44, 0x000000, 0.3).setDepth(19);
    this.fuelText = this.add.text(10, 6, 'XĂNG', { fontFamily: 'monospace', fontSize: '11px', color: '#f6f1de' }).setDepth(20);
    this.add.rectangle(52, 12, 120, 10, 0x000000, 0.6).setDepth(20);
    this.fuelFill = this.add.rectangle(54, 12, 116, 6, 0xd9b13b).setOrigin(0, 0.5).setDepth(20);
    this.zoneLabel = this.add
      .text(GAME.width / 2, 36, '', { fontFamily: 'monospace', fontSize: '11px', color: '#9aa0a6' })
      .setOrigin(0.5).setDepth(20);

    this.interactBtn = this.makeHudButton(GAME.width / 2 - 70, GAME.height - 34, 140, 'VÀO XE', () => this.toggleVehicle());
    this.garageBtn = this.makeHudButton(GAME.width / 2 + 10, GAME.height - 34, 100, 'GARA', () => this.garage.show());
    this.garageBtn.setVisible(false);
    this.makeHudButton(10, GAME.height - 34, 100, 'LÊN ĐƯỜNG', () => this.scene.start('drive'));

    this.invPanel = new InventoryPanel(this, inventory, (id) => this.useItem(id));
    this.garage = new GaragePanel(this, this.rig, inventory, () => this.refreshHud(), (spec) => this.changeVehicle(spec));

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

    // input
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE') as { [k: string]: Phaser.Input.Keyboard.Key };
    this.input.keyboard!.on('keydown-E', () => this.toggleVehicle());
    this.input.keyboard!.on('keydown-SPACE', () => this.toggleVehicle());
    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.rightButtonDown()) {
        return;
      }
      this.joyVector.x = 0;
      this.joyVector.y = 0;
      this.hintPointer.setVisible(false);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || p.rightButtonDown()) {
        return;
      }
      const dx = p.worldX - (this.mode === 'foot' ? this.player.position.x : this.car.sprite.x);
      const dy = p.worldY - (this.mode === 'foot' ? this.player.position.y : this.car.sprite.y);
      const len = Math.hypot(dx, dy);
      if (len > 12) {
        const k = Math.min(1, len / 90);
        this.joyVector.x = (dx / len) * k;
        this.joyVector.y = (dy / len) * k;
      }
    });
    const clearJoy = () => {
      this.joyVector.x = 0;
      this.joyVector.y = 0;
    };
    this.input.on('pointerup', clearJoy);
    this.input.on('pointerupoutside', clearJoy);

    this.hintPointer = this.add
      .text(GAME.width / 2, GAME.height - 60, 'WASD / kéo để đi • E để lên/xuống xe • Lục soát thùng để nhặt đồ', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f6f1de',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.refreshHud();
  }

  private hintPointer!: Phaser.GameObjects.Text;

  private makeHudButton(x: number, y: number, w: number, label: string, onTap: () => void): Phaser.GameObjects.Container {
    const bg = this.add.rectangle(x + w / 2, y + 12, w, 24, 0x2c313c, 0.9).setStrokeStyle(1, 0x8a8f98).setDepth(21);
    const text = this.add.text(x + 8, y + 4, label, { fontFamily: 'monospace', fontSize: '12px', color: '#f6f1de' }).setDepth(22);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      onTap();
    });
    return this.add.container(0, 0, [bg, text]);
  }

  private onCellTap(_index: number): void {
    if (this.mode === 'foot' && this.nearCar(110)) {
      this.garage.show();
    }
  }

  private onCellHover(index: number | null): void {
    if (index === null || this.garage.isVisible || this.mode !== 'foot') {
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
    // restart the scene so the rig/world rebuild around the new car;
    // inventory/fuel/modules persist via the shared state singletons
    this.scene.restart({ px: this.player.position.x, py: this.player.position.y });
  }

  private nearCar(dist: number): boolean {
    const p = this.player.position;
    return Phaser.Math.Distance.Between(p.x, p.y, this.car.sprite.x, this.car.sprite.y) < dist;
  }

  private toggleVehicle(): void {
    if (this.mode === 'foot') {
      if (this.nearCar(80)) {
        this.mode = 'drive';
        this.car.driving = true;
        this.player.sprite.setVisible(false);
        this.interactBtn.setVisible(false);
        this.garageBtn.setVisible(false);
        this.garage.hide();
        this.hintPointer.setVisible(false);
        this.cameras.main.startFollow(this.car.sprite, true, 0.12, 0.12);
      }
    } else {
      if (Math.abs(this.car.speedNow) < 20) {
        this.mode = 'foot';
        this.car.park();
        this.player.sprite.setPosition(this.car.sprite.x + 40, this.car.sprite.y);
        this.player.sprite.setVisible(true);
        this.interactBtn.setVisible(true);
        this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
      }
    }
  }

  private useItem(itemId: string): void {
    const def = ITEMS[itemId];
    if (!def) {
      return;
    }
    if (def.kind === 'fuel') {
      const amount = itemId === 'fuel_can' ? TUNING.fuelPerCan : TUNING.fuelPerBottle;
      this.car.addFuel(amount);
      inventory.remove(itemId, 1);
      this.floatText(this.car.sprite.x, this.car.sprite.y - 40, `+${amount} xăng`);
    } else if (def.kind === 'food' || def.id === 'water') {
      inventory.remove(itemId, 1);
      this.floatText(this.player.position.x, this.player.position.y - 20, def.id === 'water' ? 'Đã uống nước' : 'Đã ăn');
    } else {
      this.floatText(this.player.position.x, this.player.position.y - 20, def.name);
    }
    this.invPanel.refresh();
    this.refreshHud();
  }

  private floatText(x: number, y: number, msg: string): void {
    const t = this.add.text(x, y, msg, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;

    // loot respawn
    for (const spot of this.world.loot) {
      if (spot.taken && this.time.now >= spot.respawnAt) {
        spot.taken = false;
        spot.offer = undefined;
        spot.declined = false;
        spot.sprite.setVisible(true);
        spot.glow.setVisible(true);
      }
    }

    if (this.mode === 'foot') {
      this.updateFoot(dt);
    } else {
      this.updateDrive(dt);
    }

    this.rig.syncTo(this.car.sprite);
    this.updateInteractButtons();
    this.updateFuelBar();
    this.production.update(dt);
  }

  private updateFoot(_dt: number): void {
    let mx = 0;
    let my = 0;
    const k = this.keys;
    if (k.A.isDown || k.LEFT.isDown) mx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) mx += 1;
    if (k.W.isDown || k.UP.isDown) my -= 1;
    if (k.S.isDown || k.DOWN.isDown) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    } else {
      mx = this.joyVector.x;
      my = this.joyVector.y;
    }
    this.player.setMove(mx, my);
    this.player.update();

    const p = this.player.position;

    // loot prompt: roll an item, let the player pick or skip
    for (const spot of this.world.loot) {
      if (spot.taken || spot.declined) {
        continue;
      }
      const dist = Phaser.Math.Distance.Between(p.x, p.y, spot.x, spot.y);
      if (dist > 70) {
        spot.declined = false;
        continue;
      }
      if (dist < 30) {
        if (!spot.offer) {
          const pool = LOOT_POOLS[spot.pool] ?? LOOT_POOLS.interior;
          spot.offer = pool[Math.floor(Math.random() * pool.length)];
        }
        this.openLootPrompt(spot);
      }
    }

    // POI gates -> enter that POI's standalone map
    for (const gate of this.world.gates) {
      if (p.x > gate.x && p.x < gate.x + gate.w && p.y > gate.y && p.y < gate.y + gate.h) {
        worldState.returnTo = 'main';
        this.floatText(gate.x + gate.w / 2, gate.y - 10, `Vào ${gate.label}`);
        this.scene.start(gate.scene);
        return;
      }
    }
  }

  private openLootPrompt(spot: (typeof this.world.loot)[number]): void {
    if (this.lootPrompt || !spot.offer) {
      return;
    }
    const itemId = spot.offer;
    this.lootPrompt = showLootPrompt(
      this,
      itemId,
      installCompareLines(itemId, carModules),
      () => {
        this.lootPrompt = null;
        inventory.add(itemId);
        spot.taken = true;
        spot.offer = undefined;
        spot.sprite.setVisible(false);
        spot.glow.setVisible(false);
        spot.respawnAt = this.time.now + TUNING.lootRespawnMs;
        this.floatText(spot.x, spot.y - 16, `+${ITEMS[itemId].name}`);
        this.invPanel.refresh();
      },
      () => {
        this.lootPrompt = null;
        spot.offer = undefined;
        spot.declined = true;
      },
    );
  }

  private updateDrive(dt: number): void {
    const k = this.keys;
    let throttle = 0;
    let steer = 0;
    if (k.W.isDown || k.UP.isDown) throttle += 1;
    if (k.S.isDown || k.DOWN.isDown) throttle -= 1;
    if (k.A.isDown || k.LEFT.isDown) steer -= 1;
    if (k.D.isDown || k.RIGHT.isDown) steer += 1;
    if (this.joyVector.x !== 0 || this.joyVector.y !== 0) {
      throttle = 1;
      steer = Phaser.Math.Clamp(this.joyVector.x * 2.2, -1, 1);
    }
    this.car.drive(throttle, steer, dt);
  }

  private updateInteractButtons(): void {
    const near = this.mode === 'foot' && this.nearCar(80);
    this.interactBtn.setVisible(this.mode === 'foot' && this.nearCar(80));
    (this.interactBtn.list[1] as Phaser.GameObjects.Text).setText(near ? 'VÀO XE' : '');
    this.garageBtn.setVisible(near);
    if (this.mode === 'drive') {
      (this.interactBtn.list[1] as Phaser.GameObjects.Text).setText('');
    }
  }

  private updateFuelBar(): void {
    const frac = this.car.fuel / this.car.maxFuel;
    this.fuelFill.width = Math.max(0, 116 * frac);
    this.fuelFill.fillColor = frac > 0.4 ? 0xd9b13b : 0xe63946;
    this.fuelText.setText(`XĂNG ${Math.ceil(this.car.fuel)}`);
  }

  private refreshHud(): void {
    this.invPanel.refresh();
    this.rig.refreshCells();
  }
}
