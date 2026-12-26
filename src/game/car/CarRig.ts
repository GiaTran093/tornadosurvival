import Phaser from 'phaser';
import { CarModules, CELL_COLORS } from './Modules.ts';
import { carModules } from '../state.ts';

/**
 * Cutaway car visual: the physics sprite plus a live module grid drawn
 * over the open cabin. Tapping a cell reports the index to the garage
 * panel, which handles part install / comparison.
 */
export class CarRig {
  readonly modules: CarModules;
  private readonly sprite: Phaser.Physics.Arcade.Sprite;

  private readonly cellLayer: Phaser.GameObjects.Container;
  private readonly cells: Phaser.GameObjects.Rectangle[] = [];
  private readonly cellBg: Phaser.GameObjects.Rectangle[] = [];
  private readonly levelTexts: Phaser.GameObjects.Text[] = [];
  private selected = -1;
  private readonly onSelect: (index: number) => void;

  constructor(
    scene: Phaser.Scene,
    sprite: Phaser.Physics.Arcade.Sprite,
    onSelect: (index: number) => void,
    modules?: CarModules,
    onHover?: (index: number | null) => void,
  ) {
    this.modules = modules ?? carModules;
    this.onSelect = onSelect;
    this.sprite = sprite;

    this.cellLayer = scene.add.container(sprite.x, sprite.y).setDepth(12);

    const { cols, rows } = this.modules.spec;
    const cellW = sprite.displayWidth / cols;
    const cellH = sprite.displayHeight / rows;
    for (let i = 0; i < cols * rows; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = -sprite.displayWidth / 2 + cellW * (col + 0.5);
      const y = -sprite.displayHeight / 2 + cellH * (row + 0.5);
      const bg = scene.add.rectangle(x, y, cellW - 1, cellH - 1, 0x14161c).setDepth(8);
      const cell = scene.add.rectangle(x, y, cellW - 2, cellH - 2, 0xffffff).setDepth(9);
      cell.setInteractive({ useHandCursor: true });
      cell.on('pointerdown', () => this.select(i));
      if (onHover) {
        cell.on('pointerover', () => onHover(i));
        cell.on('pointerout', () => onHover(null));
      }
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
  }

  syncTo(sprite: Phaser.Physics.Arcade.Sprite): void {
    this.cellLayer.setPosition(sprite.x, sprite.y);
    this.cellLayer.setRotation(sprite.rotation);
  }

  select(index: number): void {
    this.selected = index;
    this.refreshCells();
    this.onSelect(index);
  }

  clearSelection(): void {
    this.selected = -1;
    this.refreshCells();
  }

  get selectedIndex(): number {
    return this.selected;
  }

  /** World point -> grid cell index (for collision damage mapping). */
  cellIndexAt(sprite: Phaser.Physics.Arcade.Sprite, worldX: number, worldY: number): number {
    const dx = worldX - sprite.x;
    const dy = worldY - sprite.y;
    const rad = Phaser.Math.DegToRad(-sprite.angle);
    const { cols, rows } = this.modules.spec;
    const lx = (dx * Math.cos(rad) - dy * Math.sin(rad)) / sprite.scaleX + sprite.width / 2;
    const ly = (dx * Math.sin(rad) + dy * Math.cos(rad)) / sprite.scaleY + sprite.height / 2;
    const col = Phaser.Math.Clamp(Math.floor((lx / sprite.width) * cols), 0, cols - 1);
    const row = Phaser.Math.Clamp(Math.floor((ly / sprite.height) * rows), 0, rows - 1);
    return row * cols + col;
  }

  /**
   * World-space rect of one module cell — the per-slot hitbox used by
   * damage systems (tornado mode, crashes). `angle` is the car's rotation
   * so callers can transform points into the cell's local frame.
   */
  cellWorldRect(index: number): { x: number; y: number; w: number; h: number; angle: number } | null {
    if (!this.modules.cells[index]) {
      return null;
    }
    const { cols, rows } = this.modules.spec;
    const col = index % cols;
    const row = Math.floor(index / cols);
    const texW = this.sprite.width;
    const texH = this.sprite.height;
    // cell center in texture px, then to world (mirror of cellIndexAt)
    const lx = ((col + 0.5) / cols) * texW - texW / 2;
    const ly = ((row + 0.5) / rows) * texH - texH / 2;
    const rad = Phaser.Math.DegToRad(this.sprite.angle);
    const cs = Math.cos(rad);
    const sn = Math.sin(rad);
    const dx = lx * this.sprite.scaleX;
    const dy = ly * this.sprite.scaleY;
    const cx = this.sprite.x + dx * cs - dy * sn;
    const cy = this.sprite.y + dx * sn + dy * cs;
    return {
      x: cx - (texW / cols) * this.sprite.scaleX / 2,
      y: cy - (texH / rows) * this.sprite.scaleY / 2,
      w: (texW / cols) * this.sprite.scaleX,
      h: (texH / rows) * this.sprite.scaleY,
      angle: this.sprite.angle,
    };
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
      const lvText =
        cell.type === 'garden' ? (cell.planters > 1 ? `${cell.planters}` : cell.broken ? 'X' : '') : cell.level > 1 ? `${cell.level}` : cell.broken ? 'X' : '';
      this.levelTexts[i].setText(lvText);
      this.levelTexts[i].setColor(cell.broken ? '#e63946' : '#f6f1de');
    }
  }
}
