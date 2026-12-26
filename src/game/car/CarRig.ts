import Phaser from 'phaser';
import { GAME } from '../config.ts';
import { CarModules, GRID_COLS, GRID_ROWS, MODULE_INFO, type ModuleType } from './Modules.ts';

const CELL_COLORS: Record<ModuleType, number> = {
  engine: MODULE_INFO.engine.color,
  wheel: MODULE_INFO.wheel.color,
  seat: MODULE_INFO.seat.color,
  armor: MODULE_INFO.armor.color,
  fuel: MODULE_INFO.fuel.color,
  battery: MODULE_INFO.battery.color,
};

const PANEL_W = 320;
const PANEL_H = 118;
const PANEL_X = (GAME.width - PANEL_W) / 2;
const PANEL_Y = GAME.height - 140;

/**
 * Cutaway car visual: the physics sprite plus a live 6x3 module grid drawn
 * over the open cabin. Clicking a cell opens the service panel
 * (repair / upgrade) — this is the "look inside the car" view.
 */
export class CarRig {
  readonly modules: CarModules;
  panelOpen = false;

  private readonly scene: Phaser.Scene;
  private readonly cellLayer: Phaser.GameObjects.Container;
  private readonly cells: Phaser.GameObjects.Rectangle[] = [];
  private readonly cellBg: Phaser.GameObjects.Rectangle[] = [];
  private readonly levelTexts: Phaser.GameObjects.Text[] = [];
  private readonly panel: Phaser.GameObjects.Container;
  private readonly panelTitle: Phaser.GameObjects.Text;
  private readonly panelDesc: Phaser.GameObjects.Text;
  private readonly panelStats: Phaser.GameObjects.Text;
  private readonly panelHpFill: Phaser.GameObjects.Rectangle;
  private readonly repairBtn: Phaser.GameObjects.Container;
  private readonly upgradeBtn: Phaser.GameObjects.Container;
  private readonly repairLabel: Phaser.GameObjects.Text;
  private readonly upgradeLabel: Phaser.GameObjects.Text;
  private selected = -1;
  private readonly onResourcesChange: () => void;

  constructor(
    scene: Phaser.Scene,
    sprite: Phaser.Physics.Arcade.Sprite,
    onResourcesChange: () => void,
  ) {
    this.scene = scene;
    this.modules = new CarModules();
    this.onResourcesChange = onResourcesChange;

    this.cellLayer = scene.add.container(sprite.x, sprite.y).setDepth(12);

    const cellW = sprite.displayWidth / GRID_COLS;
    const cellH = sprite.displayHeight / GRID_ROWS;
    for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) {
      const col = i % GRID_COLS;
      const row = Math.floor(i / GRID_COLS);
      const x = -sprite.displayWidth / 2 + cellW * (col + 0.5);
      const y = -sprite.displayHeight / 2 + cellH * (row + 0.5);
      const bg = scene.add.rectangle(x, y, cellW - 1, cellH - 1, 0x14161c).setDepth(8);
      const cell = scene.add.rectangle(x, y, cellW - 2, cellH - 2, 0xffffff).setDepth(9);
      cell.setInteractive({ useHandCursor: true });
      cell.on('pointerdown', () => this.select(i));
      const lv = scene.add
        .text(x + cellW / 2 - 5, y - cellH / 2 + 1, '', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f6f1de',
        })
        .setDepth(10);
      this.cellBg.push(bg);
      this.cells.push(cell);
      this.levelTexts.push(lv);
      this.cellLayer.add([bg, cell, lv]);
    }
    this.refreshCells();

    // --- service panel (local coords inside container) ---
    const shade = scene.add
      .rectangle(PANEL_W / 2, PANEL_H / 2, PANEL_W, PANEL_H, 0x10131a, 0.92)
      .setStrokeStyle(2, 0x8a8f98);
    this.panelTitle = scene.add
      .text(14, 10, '', { fontFamily: 'monospace', fontSize: '15px', color: '#f6f1de' });
    this.panelDesc = scene.add
      .text(14, 32, '', { fontFamily: 'monospace', fontSize: '11px', color: '#9aa0a6' });
    this.panelStats = scene.add
      .text(14, 52, '', { fontFamily: 'monospace', fontSize: '11px', color: '#f6f1de' });
    const hpBg = scene.add.rectangle(14, 74, PANEL_W - 28, 8, 0x000000, 0.6);
    this.panelHpFill = scene.add.rectangle(14, 74, PANEL_W - 28, 6, 0x7bd88f).setOrigin(0, 0.5);

    this.repairBtn = this.makeButton(14, 88, 'SỬA', () => this.doRepair());
    this.upgradeBtn = this.makeButton(PANEL_W / 2 + 16, 88, 'NÂNG CẤP', () => this.doUpgrade());
    const closeBtn = this.makeButton(PANEL_W - 74, 88, 'ĐÓNG', () => this.closePanel());
    this.repairLabel = this.repairBtn.getAt(1) as Phaser.GameObjects.Text;
    this.upgradeLabel = this.upgradeBtn.getAt(1) as Phaser.GameObjects.Text;

    this.panel = scene.add
      .container(PANEL_X, PANEL_Y, [shade, this.panelTitle, this.panelDesc, this.panelStats, hpBg, this.panelHpFill, this.repairBtn, this.upgradeBtn, closeBtn])
      .setDepth(30);
    this.panel.setVisible(false);
  }

  private makeButton(x: number, y: number, text: string, onTap: () => void): Phaser.GameObjects.Container {
    const label = this.scene.add
      .text(x + 9, y, text, { fontFamily: 'monospace', fontSize: '13px', color: '#f6f1de' });
    const zone = this.scene.add
      .rectangle(x + label.width / 2 + 9, y + 8, label.width + 18, 22, 0x2c313c)
      .setStrokeStyle(1, 0x8a8f98);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      onTap();
    });
    const btn = this.scene.add.container(0, 0, [zone, label]);
    return btn;
  }

  syncTo(sprite: Phaser.Physics.Arcade.Sprite): void {
    this.cellLayer.setPosition(sprite.x, sprite.y);
    this.cellLayer.setRotation(sprite.rotation);
  }

  select(index: number): void {
    this.selected = index;
    this.panelOpen = true;
    this.refreshCells();
    this.renderPanel();
    this.panel.setVisible(true);
  }

  closePanel(): void {
    this.panelOpen = false;
    this.selected = -1;
    this.panel.setVisible(false);
  }

  /** World point -> grid cell index (for collision damage mapping). */
  cellIndexAt(sprite: Phaser.Physics.Arcade.Sprite, worldX: number, worldY: number): number {
    const dx = worldX - sprite.x;
    const dy = worldY - sprite.y;
    const rad = Phaser.Math.DegToRad(-sprite.angle);
    const lx = (dx * Math.cos(rad) - dy * Math.sin(rad)) / sprite.scaleX + sprite.width / 2;
    const ly = (dx * Math.sin(rad) + dy * Math.cos(rad)) / sprite.scaleY + sprite.height / 2;
    const col = Phaser.Math.Clamp(Math.floor((lx / sprite.width) * GRID_COLS), 0, GRID_COLS - 1);
    const row = Phaser.Math.Clamp(Math.floor((ly / sprite.height) * GRID_ROWS), 0, GRID_ROWS - 1);
    return row * GRID_COLS + col;
  }

  refreshCells(): void {
    for (let i = 0; i < this.cells.length; i += 1) {
      const cell = this.modules.cells[i];
      const base = CELL_COLORS[cell.type];
      const hpFrac = cell.hp / cell.maxHp;
      const r = ((base >> 16) & 0xff) * (0.35 + 0.65 * hpFrac);
      const g = ((base >> 8) & 0xff) * (0.35 + 0.65 * hpFrac);
      const b = (base & 0xff) * (0.35 + 0.65 * hpFrac);
      this.cells[i].setFillStyle(cell.broken ? 0x1c1c22 : Phaser.Display.Color.GetColor(r, g, b));
      this.cellBg[i].setFillStyle(i === this.selected ? 0xf6f1de : 0x14161c);
      this.levelTexts[i].setText(cell.level > 1 ? `${cell.level}` : cell.broken ? 'X' : '');
      this.levelTexts[i].setColor(cell.broken ? '#e63946' : '#f6f1de');
    }
  }

  private renderPanel(): void {
    if (this.selected < 0) {
      return;
    }
    const cell = this.modules.cells[this.selected];
    const info = MODULE_INFO[cell.type];
    this.panelTitle.setText(`${info.name} — Ô ${this.selected + 1}`);
    this.panelTitle.setColor(cell.broken ? '#e63946' : '#f6f1de');
    this.panelDesc.setText(`${info.desc} | Cấp ${cell.level}/${3}${cell.broken ? ' | HỎNG' : ''}`);
    this.panelStats.setText(`HP ${Math.ceil(cell.hp)}/${cell.maxHp} | Phế liệu: ${this.modules.scrap}`);
    this.panelHpFill.width = Math.max(0, (PANEL_W - 32) * (cell.hp / cell.maxHp));
    this.panelHpFill.fillColor = cell.broken ? 0xe63946 : cell.hp > 50 ? 0x7bd88f : 0xf4d35e;
    const repairCost = this.modules.repairCost(this.selected);
    const upCost = this.modules.upgradeCost(this.selected);
    this.repairLabel.setText(`SỬA (${repairCost === Infinity ? '—' : repairCost})`);
    this.upgradeLabel.setText(`NÂNG CẤP (${upCost === Infinity ? 'MAX' : upCost})`);
  }

  private doRepair(): void {
    if (this.modules.repair(this.selected)) {
      this.refreshCells();
      this.renderPanel();
      this.onResourcesChange();
    }
  }

  private doUpgrade(): void {
    if (this.modules.upgrade(this.selected)) {
      this.refreshCells();
      this.renderPanel();
      this.onResourcesChange();
    }
  }
}
