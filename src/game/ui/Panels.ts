import Phaser from 'phaser';
import { GAME } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { MODULE_INFO } from '../car/Modules.ts';
import { Inventory } from '../items/Items.ts';
import type { CarModules } from '../car/Modules.ts';

const MONO = 'monospace';

function makeText(scene: Phaser.Scene, x: number, y: number, text: string, size = 12, color = '#f6f1de'): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: MONO, fontSize: `${size}px`, color });
}

function makePanel(scene: Phaser.Scene, w: number, h: number): Phaser.GameObjects.Container {
  const shade = scene.add.rectangle(w / 2, h / 2, w, h, 0x10131a, 0.94).setStrokeStyle(2, 0x8a8f98);
  return scene.add.container(0, 0, [shade]);
}

function makeButton(scene: Phaser.Scene, x: number, y: number, w: number, label: string, onTap: () => void): Phaser.GameObjects.Container {
  const bg = scene.add.rectangle(x + w / 2, y + 11, w, 22, 0x2c313c).setStrokeStyle(1, 0x8a8f98);
  const text = makeText(scene, x + 6, y + 3, label, 12);
  bg.setInteractive({ useHandCursor: true });
  bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
    p.event?.stopPropagation?.();
    onTap();
  });
  return scene.add.container(0, 0, [bg, text]);
}

/** Bag UI: lists every item; fuel items can be used immediately. */
export class InventoryPanel {
  private readonly container: Phaser.GameObjects.Container;
  private readonly listBox: Phaser.GameObjects.Container;
  private readonly countText: Phaser.GameObjects.Text;
  private readonly toggleBtn: Phaser.GameObjects.Container;
  private readonly inventory: Inventory;
  private readonly onUseItem: (itemId: string) => void;
  private open = false;

  constructor(
    scene: Phaser.Scene,
    inventory: Inventory,
    onUseItem: (itemId: string) => void,
  ) {
    this.inventory = inventory;
    this.onUseItem = onUseItem;
    const W = 300;
    const H = 300;
    this.toggleBtn = makeButton(scene, GAME.width - 92, 44, 82, 'TÚI ĐỒ', () => this.toggle());
    this.countText = makeText(scene, GAME.width - 92, 30, '', 11, '#9aa0a6');

    this.listBox = scene.add.container(0, 0);
    this.container = scene.add
      .container((GAME.width - W) / 2, (GAME.height - H) / 2 - 20, [
        makePanel(scene, W, H),
        makeText(scene, 12, 10, 'TÚI ĐỒ', 16),
        makeButton(scene, W - 66, 8, 54, 'ĐÓNG', () => this.toggle()),
      ])
      .setDepth(45)
      .setVisible(false);
    const inner = this.container.list[0] as Phaser.GameObjects.Rectangle;
    inner.setSize(W, H);
    scene.add.existing(this.container);
    this.container.add(this.listBox);
  }

  toggle(): void {
    this.open = !this.open;
    this.container.setVisible(this.open);
    this.toggleBtn.setVisible(!this.open);
    if (this.open) {
      this.renderList();
    }
  }

  refresh(): void {
    this.countText.setText(`Túi: ${this.inventory.size} loại`);
    if (this.open) {
      this.renderList();
    }
  }

  private renderList(): void {
    this.listBox.removeAll(true);
    const entries = this.inventory.list();
    if (entries.length === 0) {
      this.listBox.add(makeText(this.listBox.scene, 20, 60, 'Trống — đi khám phá các địa điểm!', 12, '#9aa0a6'));
      return;
    }
    let y = 44;
    for (const entry of entries) {
      const def = entry.def;
      const kindLabel =
        def.kind === 'part' ? `Linh kiện ${MODULE_INFO[def.moduleType ?? 'engine'].name} T${def.tier}` :
        def.kind === 'fuel' ? 'Nhiên liệu' :
        def.kind === 'food' ? 'Thực phẩm' : 'Vật phẩm';
      this.listBox.add(makeText(this.listBox.scene, 14, y, `${def.name} ×${entry.count}`, 13, '#f6f1de'));
      this.listBox.add(makeText(this.listBox.scene, 14, y + 14, `${kindLabel} — ${def.desc}`, 10, '#9aa0a6'));
      if (def.kind === 'fuel') {
        const btn = makeButton(this.listBox.scene, 240, y - 2, 52, 'DÙNG', () => {
          this.onUseItem(def.id);
          this.refresh();
        });
        this.listBox.add(btn);
      }
      y += 44;
      if (y > 260) {
        break;
      }
    }
  }
}

/**
 * Garage: 6 module cells of the car + install flow. Selecting a cell
 * lists matching parts from the bag with an old-vs-new stat comparison.
 */
export class GaragePanel {
  private readonly container: Phaser.GameObjects.Container;
  private readonly detailBox: Phaser.GameObjects.Container;
  private readonly modules: CarModules;
  private readonly rig: CarRig;
  private readonly inventory: Inventory;
  private selectedCell = -1;
  private visible = false;
  private readonly onChanged: () => void;

  constructor(
    scene: Phaser.Scene,
    rig: CarRig,
    inventory: Inventory,
    onChanged: () => void,
  ) {
    this.rig = rig;
    this.modules = rig.modules;
    this.inventory = inventory;
    this.onChanged = onChanged;

    const W = 340;
    const H = 210;
    const x = (GAME.width - W) / 2;
    const y = GAME.height - H - 8;

    const header = makeText(scene, x + 12, y + 10, 'GARA — lắp linh kiện', 15);
    const closeBtn = makeButton(scene, x + W - 70, y + 8, 58, 'ĐÓNG', () => this.hide());

    // module cell buttons
    const cellBox = scene.add.container(x + 12, y + 40);
    const { cols, rows } = this.modules.spec;
    const cw = (W - 40) / cols;
    const ch = 44;
    for (let i = 0; i < cols * rows; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const info = MODULE_INFO[this.modules.cells[i].type];
      const cell = scene.add.rectangle(col * cw + cw / 2, row * ch + ch / 2, cw - 6, ch - 6, info.color, 0.9)
        .setStrokeStyle(2, 0xf6f1de, 0);
      const label = makeText(scene, col * cw + 4, row * ch + 4, `${info.name}\nLv${this.modules.cells[i].level}`, 10);
      label.setLineSpacing(0);
      const idx = i;
      cell.setInteractive({ useHandCursor: true });
      cell.on('pointerdown', () => this.selectCell(idx));
      cellBox.add([cell, label]);
    }

    this.detailBox = scene.add.container(x + 12, y + 96);

    this.container = scene.add
      .container(0, 0, [makePanel(scene, W, H), header, closeBtn, cellBox, this.detailBox])
      .setDepth(44)
      .setVisible(false);
    (this.container.list[0] as Phaser.GameObjects.Rectangle).setSize(W, H);
    this.container.setPosition(x, y);
    scene.add.existing(this.container);
  }

  show(): void {
    this.visible = true;
    this.container.setVisible(true);
    this.renderCells();
  }

  hide(): void {
    this.visible = false;
    this.selectedCell = -1;
    this.container.setVisible(false);
    this.rig.clearSelection();
  }

  get isVisible(): boolean {
    return this.visible;
  }

  private renderCells(): void {
    const cellBox = this.container.list[3] as Phaser.GameObjects.Container;
    const { cols } = this.modules.spec;
    const cw = 300 / cols;
    cellBox.removeAll(true);
    for (let i = 0; i < this.modules.cells.length; i += 1) {
      const cell = this.modules.cells[i];
      const info = MODULE_INFO[cell.type];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const rect = scene_rect(this.container.scene, col * cw + cw / 2, row * 44 + 22, cw - 6, 38, info.color, cell.broken ? 0.25 : 0.9)
        .setStrokeStyle(2, i === this.selectedCell ? 0xf6f1de : 0x000000, i === this.selectedCell ? 1 : 0.4);
      const label = makeText(this.container.scene, col * cw + 4, row * 44 + 6, `${info.name}\nLv${cell.level}${cell.broken ? ' HỎNG' : ''}`, 10, cell.broken ? '#e63946' : '#f6f1de');
      const idx = i;
      rect.setInteractive({ useHandCursor: true });
      rect.on('pointerdown', () => this.selectCell(idx));
      cellBox.add([rect, label]);
    }
  }

  private selectCell(index: number): void {
    this.selectedCell = index;
    this.rig.select(index);
    this.renderCells();
    this.renderDetail();
  }

  private renderDetail(): void {
    this.detailBox.removeAll(true);
    const scene = this.detailBox.scene;
    if (this.selectedCell < 0) {
      this.detailBox.add(makeText(scene, 0, 0, 'Chọn 1 module để xem linh kiện phù hợp.', 11, '#9aa0a6'));
      return;
    }
    const cell = this.modules.cells[this.selectedCell];
    const info = MODULE_INFO[cell.type];
    const parts = this.inventory.partsFor(cell.type);
    const statsNow = this.modules.stats();

    let y = 0;
    this.detailBox.add(makeText(scene, 0, y, `${info.name} — đang Lv${cell.level}${cell.broken ? ' (HỎNG)' : ''}`, 12));
    y += 18;
    if (parts.length === 0) {
      this.detailBox.add(makeText(scene, 0, y, 'Túi đồ không có linh kiện cho module này.', 11, '#9aa0a6'));
      return;
    }
    for (const entry of parts) {
      const tier = entry.def.tier ?? 1;
      const newLevel = Math.max(cell.level, Math.min(tier, 3));
      const statsNew = this.modules.stats({ index: this.selectedCell, level: newLevel });
      const dSpeed = (statsNew.speedMul - statsNow.speedMul) * 100;
      const dHandle = (statsNew.handlingMul - statsNow.handlingMul) * 100;
      const dArmor = (statsNow.damageMul - statsNew.damageMul) * 100;
      const delta =
        (dSpeed >= 0.05 ? ` Tốc độ+${dSpeed.toFixed(0)}%` : '') +
        (dHandle >= 0.05 ? ` Lái+${dHandle.toFixed(0)}%` : '') +
        (dArmor >= 0.05 ? ` Giáp+${dArmor.toFixed(0)}%` : '');
      const line = `${entry.def.name} ×${entry.count} → Lv${newLevel}${cell.broken ? ' +sửa' : ''}${delta || ' (không đổi)'}`;
      const itemId = entry.def.id;
      const btn = makeButton(scene, 210, y - 3, 60, 'LẮP', () => {
        if (this.inventory.remove(itemId, 1)) {
          this.modules.installPart(this.selectedCell, tier);
          this.rig.refreshCells();
          this.renderCells();
          this.renderDetail();
          this.onChanged();
        }
      });
      this.detailBox.add(makeText(scene, 0, y, line, 11, '#f6f1de'));
      this.detailBox.add(btn);
      y += 24;
      if (y > 90) {
        break;
      }
    }
  }
}

function scene_rect(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  alpha = 1,
): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, color, alpha);
}
