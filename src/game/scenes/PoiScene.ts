import Phaser from 'phaser';
import { GAME, TUNING } from '../config.ts';
import { Player } from '../objects/Player.ts';
import { poiDef, type PoiId } from '../world/PoiMaps.ts';
import { buildTileLayer, makeTileset, type SubMapDef } from '../world/TileKit.ts';
import { LOOT_POOLS, type LootSpot } from '../world/WorldMap.ts';
import { inventory } from '../state.ts';
import { InventoryPanel } from '../ui/Panels.ts';
import { ITEMS } from '../items/Items.ts';
import { paintTextures } from '../textures.ts';

type SubKey = 'outdoor' | 'indoor';

/**
 * Standalone POI map (Pokemon-style): an outdoor lot with fences, props
 * and a building; the building door leads to a tile-based interior
 * (counters, shelves). Exit at the gate offers: back to overworld or
 * back to the driving mode.
 */
export class PoiScene extends Phaser.Scene {
  private readonly poiId: PoiId;
  private player!: Player;
  private invPanel!: InventoryPanel;
  private keys!: { [k: string]: Phaser.Input.Keyboard.Key };
  private joyVector = { x: 0, y: 0 };

  private current: SubKey = 'outdoor';
  private layer: Phaser.Tilemaps.TilemapLayer | null = null;
  private tileCollider: Phaser.Physics.Arcade.Collider | null = null;
  private colliders!: Phaser.Physics.Arcade.StaticGroup;
  private subGroup: Phaser.GameObjects.Container | null = null;
  private loot: LootSpot[] = [];
  private doors: { zone: Phaser.GameObjects.Zone; to: SubKey; w: number; h: number }[] = [];
  private exitZone!: Phaser.GameObjects.Zone;
  private exitPromptOpen = false;

  constructor(key: string, poiId: PoiId) {
    super(key);
    this.poiId = poiId;
  }

  create(): void {
    paintTextures(this);
    makeTileset(this);
    const def = poiDef(this.poiId);

    this.colliders = this.physics.add.staticGroup();
    this.player = new Player(this, def.outdoor.spawn[0], def.outdoor.spawn[1]);
    this.physics.add.collider(this.player.sprite, this.colliders);
    this.physics.world.setBounds(0, 0, def.outdoor.w * 16, def.outdoor.h * 16);
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);

    this.buildSubMap('outdoor');

    // exit zone at the bottom gate (well away from spawn)
    this.exitZone = this.add.zone(def.outdoor.w * 16 / 2, def.outdoor.h * 16 - 30, 110, 34);

    this.invPanel = new InventoryPanel(this, inventory, (id) => this.useItem(id));

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as { [k: string]: Phaser.Input.Keyboard.Key };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) {
        return;
      }
      const dx = p.worldX - this.player.position.x;
      const dy = p.worldY - this.player.position.y;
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

    this.add
      .text(GAME.width / 2, GAME.height - 20, 'Đi bộ thu gom đồ • Vào nhà khám phá • Cổng dưới = lối ra', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f6f1de',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private subDef(key: SubKey): SubMapDef {
    const def = poiDef(this.poiId);
    return key === 'outdoor' ? def.outdoor : (def.indoor as SubMapDef);
  }

  private buildSubMap(key: SubKey): void {
    const def = poiDef(this.poiId);
    const sub = this.subDef(key);

    // tear down previous sub-map
    this.layer?.destroy();
    this.tileCollider?.destroy();
    this.colliders.clear(true, true);
    this.subGroup?.destroy(true);
    for (const d of this.doors) {
      d.zone.destroy();
    }
    this.doors = [];
    this.loot = [];

    const { layer, width, height } = buildTileLayer(this, `${this.poiId}_${key}`, sub);
    this.layer = layer;
    this.tileCollider = this.physics.add.collider(this.player.sprite, layer);
    this.physics.world.setBounds(0, 0, width, height);
    this.cameras.main.setBounds(0, 0, width, height);

    // props + buildings + signs + loot in one container
    const group = this.add.container(0, 0);
    for (const p of sub.props) {
      group.add(this.add.image(p.x, p.y, p.tex).setScale(p.s ?? 1).setDepth(2).setAlpha(0.95));
    }
    for (const b of sub.buildings) {
      const img = this.add.image(b.x, b.y, b.tex).setOrigin(0, 0).setDepth(5);
      group.add(img);
      this.physics.add.existing(img, true);
      (img.body as Phaser.Physics.Arcade.Body).setSize(b.w, b.h);
      this.colliders.add(img);
    }
    group.add(
      this.add
        .text(width / 2, 8, def.name.toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#f6f1de',
          backgroundColor: '#00000088',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(6),
    );

    // loot crates
    for (const spot of sub.loot) {
      const glow = this.add.rectangle(spot.x, spot.y - 18, 12, 44, 0xf4d35e, 0.1).setDepth(3);
      const sprite = this.add.image(spot.x, spot.y, 'crate').setDepth(4).setScale(2);
      group.add([glow, sprite]);
      this.loot.push({ x: spot.x, y: spot.y, pool: spot.pool, sprite, glow, taken: false, respawnAt: 0 });
      this.tweens.add({
        targets: sprite,
        y: spot.y - 3,
        duration: 900 + Math.random() * 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.subGroup = group;

    // door zones
    for (const d of sub.doors) {
      const zone = this.add.zone(d.x + d.w / 2, d.y + d.h / 2, d.w, d.h);
      this.doors.push({ zone, to: d.to as SubKey, w: d.w, h: d.h });
    }

    // spawn player at this sub-map's entrance
    this.player.sprite.setPosition(sub.spawn[0], sub.spawn[1]);
    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    body.reset(sub.spawn[0], sub.spawn[1]);
    this.current = key;
  }

  private useItem(itemId: string): void {
    const def = ITEMS[itemId];
    if (!def) {
      return;
    }
    if (def.kind === 'fuel') {
      this.floatText('Không có xe ở đây');
      return;
    }
    if (def.kind === 'food') {
      inventory.remove(itemId, 1);
      this.floatText('Đã ăn');
    } else {
      this.floatText(def.name);
    }
    this.invPanel.refresh();
  }

  private floatText(msg: string): void {
    const t = this.add
      .text(this.player.position.x, this.player.position.y - 20, msg, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
  }

  private openExitChoice(): void {
    if (this.exitPromptOpen) {
      return;
    }
    this.exitPromptOpen = true;
    const def = poiDef(this.poiId);
    const cx = GAME.width / 2;
    const cy = GAME.height * 0.6;
    const shade = this.add.rectangle(cx, cy, GAME.width, GAME.height, 0x000000, 0.35).setDepth(30);
    const panel = this.add.container(cx, cy).setDepth(31);
    const box = this.add.rectangle(0, 0, 300, 120, 0x10131a, 0.95).setStrokeStyle(2, 0x8a8f98);
    const title = this.add.text(0, -40, 'RỜI KHỎI ' + def.name.toUpperCase(), {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f4d35e',
    }).setOrigin(0.5);

    const mkBtn = (y: number, label: string, color: number, fn: () => void) => {
      const bg = this.add.rectangle(0, y, 240, 28, color).setStrokeStyle(1, 0xf6f1de);
      const tx = this.add.text(0, y, label, { fontFamily: 'monospace', fontSize: '13px', color: '#f6f1de' }).setOrigin(0.5);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerdown', (p: Phaser.Input.Pointer) => {
        p.event?.stopPropagation?.();
        fn();
      });
      return [bg, tx];
    };

    panel.add([
      box,
      title,
      ...mkBtn(-6, 'VỀ ĐIỂM DỪNG', 0x5d8a4a, () => {
        this.scene.start('main', { px: def.ret[0], py: def.ret[1] });
      }),
      ...mkBtn(30, 'LÊN ĐƯỜNG LÁI XE', 0x4a4f58, () => {
        this.scene.start('drive');
      }),
    ]);
    shade.setInteractive();
    this.tweens.add({ targets: panel, scale: { from: 0.85, to: 1 }, duration: 180 });
  }

  update(_time: number, _delta: number): void {
    // loot respawn
    for (const spot of this.loot) {
      if (spot.taken && this.time.now >= spot.respawnAt) {
        spot.taken = false;
        spot.sprite.setVisible(true);
        spot.glow.setVisible(true);
      }
    }

    // movement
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

    // sub-map doors (building entrances / exits)
    if (this.current === 'outdoor' || this.current === 'indoor') {
      for (const d of this.doors) {
        const zx = d.zone.x - d.w / 2;
        const zy = d.zone.y - d.h / 2;
        const zw = d.w;
        const zh = d.h;
        if (p.x > zx && p.x < zx + zw && p.y > zy && p.y < zy + zh) {
          this.buildSubMap(d.to);
          break;
        }
      }
    }

    // outdoor exit -> choice panel
    if (this.current === 'outdoor' && !this.exitPromptOpen) {
      const ez = this.exitZone;
      if (p.x > ez.x - 55 && p.x < ez.x + 55 && p.y > ez.y - 17 && p.y < ez.y + 17) {
        this.openExitChoice();
      }
    }

    // loot pickup
    for (const spot of this.loot) {
      if (!spot.taken && Phaser.Math.Distance.Between(p.x, p.y, spot.x, spot.y) < 30) {
        const pool = LOOT_POOLS[spot.pool] ?? LOOT_POOLS.farm;
        const itemId = pool[Math.floor(Math.random() * pool.length)];
        inventory.add(itemId);
        spot.taken = true;
        spot.sprite.setVisible(false);
        spot.glow.setVisible(false);
        spot.respawnAt = this.time.now + TUNING.lootRespawnMs;
        const t = this.add
          .text(spot.x, spot.y - 20, `+${ITEMS[itemId].name}`, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' })
          .setOrigin(0.5)
          .setDepth(30);
        this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
        this.invPanel.refresh();
      }
    }
  }
}
