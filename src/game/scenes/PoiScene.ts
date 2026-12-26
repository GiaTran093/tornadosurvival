import Phaser from 'phaser';
import { GAME, TUNING } from '../config.ts';
import { Player } from '../objects/Player.ts';
import { buildPoiMap, poiDef, type PoiId } from '../world/PoiMaps.ts';
import { LOOT_POOLS, type LootSpot } from '../world/WorldMap.ts';
import { inventory } from '../state.ts';
import { InventoryPanel } from '../ui/Panels.ts';
import { ITEMS } from '../items/Items.ts';
import { paintTextures } from '../textures.ts';

/**
 * A standalone POI map (gas station / supermarket / police / farm).
 * One instance per POI key; entered from DriveScene prompt or from
 * the overworld gates in MainScene. Leaving returns to 'main'.
 */
export class PoiScene extends Phaser.Scene {
  private readonly poiId: PoiId;
  private map!: ReturnType<typeof buildPoiMap>;
  private player!: Player;
  private invPanel!: InventoryPanel;
  private exitZone!: Phaser.GameObjects.Zone;
  private keys!: { [k: string]: Phaser.Input.Keyboard.Key };
  private joyVector = { x: 0, y: 0 };

  constructor(key: string, poiId: PoiId) {
    super(key);
    this.poiId = poiId;
  }

  create(): void {
    paintTextures(this);
    const def = poiDef(this.poiId);
    this.map = buildPoiMap(this, this.poiId);

    this.player = new Player(this, this.map.spawnX, this.map.spawnY);
    this.physics.add.collider(this.player.sprite, this.map.colliders);
    this.physics.world.setBounds(0, 0, def.w, def.h);
    this.cameras.main.setBounds(0, 0, def.w, def.h);
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);

    // exit zone at the bottom road
    this.exitZone = this.add.zone(def.w / 2, def.h - 40, 120, 50);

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
      .text(GAME.width / 2, GAME.height - 20, 'Đi bộ thu gom đồ • Đến lối ra để về', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f6f1de',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  private useItem(itemId: string): void {
    const def = ITEMS[itemId];
    if (!def) {
      return;
    }
    if (def.kind === 'fuel') {
      // no car here — fuel cans can't be used, show note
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

  private pickupLoot(spot: LootSpot): void {
    const pool = LOOT_POOLS[spot.pool] ?? LOOT_POOLS.farm;
    const itemId = pool[Math.floor(Math.random() * pool.length)];
    inventory.add(itemId);
    spot.taken = true;
    spot.sprite.setVisible(false);
    spot.glow.setVisible(false);
    spot.respawnAt = this.time.now + TUNING.lootRespawnMs;
    this.floatTextAt(spot.x, spot.y - 20, `+${ITEMS[itemId].name}`);
    this.invPanel.refresh();
  }

  private floatTextAt(x: number, y: number, msg: string): void {
    const t = this.add.text(x, y, msg, { fontFamily: 'monospace', fontSize: '12px', color: '#f4d35e' }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
  }

  update(_time: number, _delta: number): void {
    for (const spot of this.map.loot) {
      if (spot.taken && this.time.now >= spot.respawnAt) {
        spot.taken = false;
        spot.sprite.setVisible(true);
        spot.glow.setVisible(true);
      }
    }

    // movement input (same scheme as MainScene)
    let mx = 0;
    let my = 0;
    const keys = this.keys;
    if (keys.A.isDown || keys.LEFT.isDown) mx -= 1;
    if (keys.D.isDown || keys.RIGHT.isDown) mx += 1;
    if (keys.W.isDown || keys.UP.isDown) my -= 1;
    if (keys.S.isDown || keys.DOWN.isDown) my += 1;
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

    // exit zone -> back to overworld
    const ez = this.exitZone;
    if (p.x > ez.x - 60 && p.x < ez.x + 60 && p.y > ez.y - 25 && p.y < ez.y + 25) {
      this.scene.start('main', { px: this.map.returnX, py: this.map.returnY });
      return;
    }

    // loot
    for (const spot of this.map.loot) {
      if (!spot.taken && Phaser.Math.Distance.Between(p.x, p.y, spot.x, spot.y) < 30) {
        this.pickupLoot(spot);
      }
    }
  }
}
