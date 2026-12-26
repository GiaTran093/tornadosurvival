import Phaser from 'phaser';
import { GAME } from '../config.ts';
import { CarRig } from '../car/CarRig.ts';
import { CAR_SPECS, GARDEN_MAX_PLANTERS, MODULE_INFO } from '../car/Modules.ts';
import { Inventory, ITEMS } from '../items/Items.ts';
import type { CarModules, ModuleType } from '../car/Modules.ts';

const MONO = 'monospace';

function makeText(scene: Phaser.Scene, x: number, y: number, text: string, size = 12, color = '#f6f1de'): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: MONO, fontSize: `${size}px`, color });
}

/** Panel background centered on (cx, cy) in the container's local space. */
function makePanel(scene: Phaser.Scene, w: number, h: number, cx: number, cy: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(cx, cy, w, h, 0x10131a, 0.94).setStrokeStyle(2, 0x8a8f98);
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

/** Bag UI: lists every item; usable kinds get a DÙNG button. */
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
        makePanel(scene, W, H, W / 2, H / 2),
        makeText(scene, 12, 10, 'TÚI ĐỒ', 16),
        makeButton(scene, W - 66, 8, 54, 'ĐÓNG', () => this.toggle()),
      ])
      .setDepth(45)
      .setVisible(false);
    this.container.add(this.listBox);
    scene.add.existing(this.container);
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
        def.kind === 'part'
          ? `Linh kiện ${MODULE_INFO[def.moduleType ?? 'engine'].name} T${def.tier}`
          : def.kind === 'fuel'
            ? 'Nhiên liệu'
            : def.kind === 'food'
              ? 'Thực phẩm'
              : def.kind === 'vehicle'
                ? 'Phương tiện'
                : def.mount === 'hang'
                  ? 'Phụ kiện treo'
                  : 'Vật phẩm';
      this.listBox.add(makeText(this.listBox.scene, 14, y, `${def.name} ×${entry.count}`, 13, '#f6f1de'));
      this.listBox.add(makeText(this.listBox.scene, 14, y + 14, `${kindLabel} — ${def.desc}`, 10, '#9aa0a6'));
      if (def.kind === 'fuel' || def.id === 'water' || def.kind === 'food') {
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
 * Crate loot prompt: the player chooses to take the rolled item or leave
 * the crate alone. For parts, shows how it compares with what is already
 * installed on the car.
 */
export function showLootPrompt(
  scene: Phaser.Scene,
  itemId: string,
  compareLines: string[],
  onPick: () => void,
  onSkip: () => void,
): Phaser.GameObjects.Container {
  const def = ITEMS[itemId];
  const cx = GAME.width / 2;
  const cy = GAME.height * 0.56;
  const shade = scene.add.rectangle(cx, cy, GAME.width, GAME.height, 0x000000, 0.4).setDepth(40);
  const panel = scene.add.container(cx, cy).setDepth(41);
  const W = 310;
  const H = compareLines.length > 0 ? 60 + compareLines.length * 16 + 52 : 150;
  const box = makePanel(scene, W, H, 0, 0);
  panel.add(box);
  panel.add([
    makeText(scene, -W / 2 + 14, -H / 2 + 10, 'LỤC SOÁT THÙNG', 14, '#f4d35e'),
    makeText(scene, -W / 2 + 14, -H / 2 + 32, `${def?.name ?? itemId} ×1`, 13),
    makeText(scene, -W / 2 + 14, -H / 2 + 50, def?.desc ?? '', 10, '#9aa0a6'),
  ]);
  let y = -H / 2 + 68;
  for (const line of compareLines.slice(0, 4)) {
    panel.add(makeText(scene, -W / 2 + 14, y, line, 10, '#f6f1de'));
    y += 16;
  }
  const pickBtn = makeButton(scene, -W / 2 + 16, H / 2 - 40, 130, 'NHẶT', () => {
    panel.destroy();
    shade.destroy();
    onPick();
  });
  const skipBtn = makeButton(scene, W / 2 - 146, H / 2 - 40, 130, 'BỎ QUA', () => {
    panel.destroy();
    shade.destroy();
    onSkip();
  });
  panel.add([pickBtn, skipBtn]);
  shade.setInteractive();
  scene.add.existing(panel);
  scene.tweens.add({ targets: panel, scale: { from: 0.85, to: 1 }, duration: 160 });
  return panel;
}

const UTILITY_TYPES: ModuleType[] = ['stove', 'water', 'solar'];

/**
 * Old-vs-new comparison lines for `itemId` on `modules`.
 * Used by the loot prompt (before picking) and mirrors garage logic.
 */
export function installCompareLines(itemId: string, modules: CarModules): string[] {
  const def = ITEMS[itemId];
  if (!def) {
    return [];
  }
  if (def.kind === 'vehicle' && def.carSpec) {
    const spec = CAR_SPECS[def.carSpec];
    return spec ? [`Đổi sang ${spec.name} — ${spec.cols * spec.rows} ô module`] : [];
  }
  if (def.mount === 'hang') {
    return [`Gắn ${def.name} lên xe — +1 thực phẩm mỗi vụ (tối đa 3 chậu treo)`];
  }
  if (def.kind !== 'part' || !def.moduleType) {
    return [];
  }
  const mtype = def.moduleType;
  const tier = def.tier ?? 1;
  const info = MODULE_INFO[mtype];

  if (mtype === 'garden') {
    const cell = modules.cells.find((c) => c.type === 'garden');
    if (!cell) {
      return ['Xe chưa có ô vườn — cần lắp ở gara.'];
    }
    const add = tier >= 2 ? 2 : 1;
    const next = Math.min(GARDEN_MAX_PLANTERS, cell.planters + add);
    return [
      `Ô vườn: ${cell.planters} → ${next} chậu`,
      'Mỗi chậu tự trồng +1 đồ hộp mỗi vụ',
    ];
  }

  if (UTILITY_TYPES.includes(mtype)) {
    const has = modules.countType(mtype) > 0;
    return has
      ? [`${info.name} đã lắp trên xe — module tự sản xuất tài nguyên`]
      : [`Xe chưa có ô ${info.name} — cần xe lớn hơn (Bán tải/Vans)`];
  }

  const idx = modules.cells.findIndex((c) => c.type === mtype);
  if (idx < 0) {
    return [`Xe chưa có ô ${info.name} — cần xe lớn hơn.`];
  }
  const cell = modules.cells[idx];
  const newLevel = Math.max(cell.level, Math.min(tier, 3));
  if (newLevel === cell.level && !cell.broken) {
    return [`${info.name} đang Lv${cell.level} — không nâng được thêm.`];
  }
  const now = modules.stats();
  const after = modules.stats({ index: idx, level: newLevel });
  const dSpeed = (after.speedMul - now.speedMul) * 100;
  const dHandle = (after.handlingMul - now.handlingMul) * 100;
  const dArmor = (now.damageMul - after.damageMul) * 100;
  const delta =
    (dSpeed >= 0.05 ? `Tốc độ+${dSpeed.toFixed(0)}% ` : '') +
    (dHandle >= 0.05 ? `Lái+${dHandle.toFixed(0)}% ` : '') +
    (dArmor >= 0.05 ? `Giáp+${dArmor.toFixed(0)}%` : '');
  return [
    `${info.name}: Lv${cell.level}${cell.broken ? ' (hỏng)' : ''} → Lv${newLevel}${cell.broken ? ' +sửa' : ''}`,
    delta.trim() || 'Chỉ số không đổi',
  ];
}

/**
 * Garage: module cells of the car + install flow. Selecting a cell lists
 * matching parts with old-vs-new comparison; with no selection it lists
 * hangable accessories and bigger vehicles found in the world.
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
  private readonly onVehicle: (carSpec: string) => void;

  constructor(
    scene: Phaser.Scene,
    rig: CarRig,
    inventory: Inventory,
    onChanged: () => void,
    onVehicle: (carSpec: string) => void,
  ) {
    this.rig = rig;
    this.modules = rig.modules;
    this.inventory = inventory;
    this.onChanged = onChanged;
    this.onVehicle = onVehicle;

    const W = 340;
    const H = 260;
    // absolute top-left of the panel; children use absolute coords
    const x = (GAME.width - W) / 2;
    const y = GAME.height - H - 8;
    const cx = x + W / 2;
    const cy = y + H / 2;

    const header = makeText(scene, x + 12, y + 10, 'GARA — lắp/nâng cấp', 15);
    const closeBtn = makeButton(scene, x + W - 70, y + 8, 58, 'ĐÓNG', () => this.hide());

    // module cell buttons
    const cellBox = scene.add.container(x + 12, y + 40);
    const { cols, rows } = this.modules.spec;
    const cw = (W - 40) / cols;
    const ch = 36;
    for (let i = 0; i < cols * rows; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const info = MODULE_INFO[this.modules.cells[i].type];
      const cell = scene.add.rectangle(col * cw + cw / 2, row * ch + ch / 2, cw - 6, ch - 6, info.color, 0.9)
        .setStrokeStyle(2, 0xf6f1de, 0);
      const sub =
        this.modules.cells[i].type === 'garden'
          ? `×${this.modules.cells[i].planters} chậu`
          : `Lv${this.modules.cells[i].level}`;
      const label = makeText(scene, col * cw + 4, row * ch + 4, `${info.name}\n${sub}`, 10);
      label.setLineSpacing(0);
      const idx = i;
      cell.setInteractive({ useHandCursor: true });
      cell.on('pointerdown', () => this.selectCell(idx));
      cellBox.add([cell, label]);
    }

    this.detailBox = scene.add.container(x + 12, y + 160);

    this.container = scene.add
      .container(0, 0, [makePanel(scene, W, H, cx, cy), header, closeBtn, cellBox, this.detailBox])
      .setDepth(44)
      .setVisible(false);
    scene.add.existing(this.container);
  }

  show(): void {
    this.visible = true;
    this.container.setVisible(true);
    this.renderCells();
    if (this.selectedCell < 0) {
      this.renderDetail();
    }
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
      const label =
        cell.type === 'garden'
          ? `${info.name}\n×${cell.planters} chậu${cell.broken ? ' HỎNG' : ''}`
          : `${info.name}\nLv${cell.level}${cell.broken ? ' HỎNG' : ''}`;
      const rect = scene_rect(this.container.scene, col * cw + cw / 2, row * 36 + 18, cw - 6, 32, info.color, cell.broken ? 0.25 : 0.9)
        .setStrokeStyle(2, i === this.selectedCell ? 0xf6f1de : 0x000000, i === this.selectedCell ? 1 : 0.4);
      const idx = i;
      rect.setInteractive({ useHandCursor: true });
      rect.on('pointerdown', () => this.selectCell(idx));
      cellBox.add([rect, makeText(this.container.scene, col * cw + 4, row * 36 + 3, label, 10, cell.broken ? '#e63946' : '#f6f1de')]);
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
      this.renderNoSelection();
      return;
    }
    const cell = this.modules.cells[this.selectedCell];
    const info = MODULE_INFO[cell.type];
    const parts = this.inventory.partsFor(cell.type);
    const statsNow = this.modules.stats();

    let y = 0;
    const head =
      cell.type === 'garden'
        ? `${info.name} — ${cell.planters}/${GARDEN_MAX_PLANTERS} chậu${cell.broken ? ' (HỎNG)' : ''}`
        : `${info.name} — đang Lv${cell.level}${cell.broken ? ' (HỎNG)' : ''}`;
    this.detailBox.add(makeText(scene, 0, y, head, 12));
    y += 18;
    if (parts.length === 0) {
      this.detailBox.add(
        makeText(scene, 0, y, cell.type === 'garden' ? 'Cần Thùng xốp trồng rau (ô Vườn).' : 'Túi đồ không có linh kiện cho module này.', 11, '#9aa0a6'),
      );
      return;
    }
    for (const entry of parts) {
      const tier = entry.def.tier ?? 1;
      let line: string;
      if (cell.type === 'garden') {
        const add = Math.min(GARDEN_MAX_PLANTERS - cell.planters, tier >= 2 ? 2 : 1);
        line = `${entry.def.name} ×${entry.count} → +${add} chậu (${cell.planters}→${cell.planters + add}/${GARDEN_MAX_PLANTERS})${cell.broken ? ' +sửa' : ''}`;
      } else {
        const newLevel = Math.max(cell.level, Math.min(tier, 3));
        const statsNew = this.modules.stats({ index: this.selectedCell, level: newLevel });
        const dSpeed = (statsNew.speedMul - statsNow.speedMul) * 100;
        const dHandle = (statsNew.handlingMul - statsNow.handlingMul) * 100;
        const dArmor = (statsNow.damageMul - statsNew.damageMul) * 100;
        const delta =
          (dSpeed >= 0.05 ? ` Tốc độ+${dSpeed.toFixed(0)}%` : '') +
          (dHandle >= 0.05 ? ` Lái+${dHandle.toFixed(0)}%` : '') +
          (dArmor >= 0.05 ? ` Giáp+${dArmor.toFixed(0)}%` : '');
        line = `${entry.def.name} ×${entry.count} → Lv${newLevel}${cell.broken ? ' +sửa' : ''}${delta || ' (không đổi)'}`;
      }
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
      if (y > 96) {
        break;
      }
    }
  }

  /** No cell selected: hangable accessories + bigger vehicles in the bag. */
  private renderNoSelection(): void {
    const scene = this.detailBox.scene;
    let y = 0;
    this.detailBox.add(makeText(scene, 0, y, `Xe: ${this.modules.spec.name} (${this.modules.spec.cols * this.modules.spec.rows} ô)`, 12, '#f4d35e'));
    y += 20;

    // hangable items (no slot needed)
    const hangables = this.inventory.list().filter((e) => e.def.mount === 'hang');
    for (const entry of hangables) {
      const full = this.modules.hangPlanters >= 3;
      this.detailBox.add(makeText(scene, 0, y, `${entry.def.name} ×${entry.count} — treo hông xe (+1 thực phẩm/vụ)`, 10, '#9aa0a6'));
      const btn = makeButton(scene, 240, y - 3, 70, full ? 'ĐẦY' : 'GẮN', () => {
        if (this.modules.hangPlanters < 3 && this.inventory.remove(entry.def.id, 1)) {
          this.modules.addHangPlanter();
          this.renderNoSelection();
          this.onChanged();
        }
      });
      (btn.list[0] as Phaser.GameObjects.Rectangle).setAlpha(full ? 0.4 : 1);
      this.detailBox.add(btn);
      y += 24;
    }

    // vehicles found in the world
    const vehicles = this.inventory.list().filter((e) => e.def.kind === 'vehicle' && e.def.carSpec);
    for (const entry of vehicles) {
      const spec = CAR_SPECS[entry.def.carSpec ?? ''];
      this.detailBox.add(
        makeText(scene, 0, y, `${entry.def.name} ×${entry.count} — ${spec ? spec.name + ` (${spec.cols * spec.rows} ô)` : ''}`, 10, '#9aa0a6'),
      );
      const specId = entry.def.carSpec ?? '';
      const itemId = entry.def.id;
      const btn = makeButton(scene, 240, y - 3, 70, 'ĐỔI', () => {
        if (this.inventory.remove(itemId, 1)) {
          this.onVehicle(specId);
        }
      });
      this.detailBox.add(btn);
      y += 24;
    }

    if (hangables.length === 0 && vehicles.length === 0) {
      this.detailBox.add(makeText(scene, 0, y, 'Chọn 1 ô module để lắp linh kiện.', 11, '#9aa0a6'));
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
