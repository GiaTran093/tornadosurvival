import Phaser from 'phaser';
import { GAME, ROAD } from '../config.ts';

const SCENERY_SPAN = 1700;
const SCENERY_COUNT = 14;

type PropKind = 'building' | 'ruin' | 'pole' | 'deadTree' | 'wreckProp' | 'cross';

interface Prop {
  kind: PropKind;
  img: Phaser.GameObjects.Image | null;
  depth: number;
  side: number;
  scale: number;
}

/**
 * Endless road with a gentle S-curve, drawn as a polygon every frame.
 * Arid post-climate-change scenery (ruined buildings, poles, dead trees,
 * wrecked props) scrolls past on both shoulders; occasional cross streets.
 */
export class RoadScroller {
  distance = 0;
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly props: Prop[] = [];

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(0);
    const kinds: PropKind[] = ['building', 'ruin', 'pole', 'deadTree', 'wreckProp', 'building', 'ruin', 'pole', 'deadTree', 'wreckProp', 'building', 'ruin', 'pole', 'deadTree'];
    for (let i = 0; i < SCENERY_COUNT; i += 1) {
      const kind = kinds[i % kinds.length];
      const img = kind === 'cross' ? null : scene.add.image(-100, -100, kind).setDepth(1);
      if (img) {
        img.setScale(Phaser.Math.FloatBetween(1.6, 2.4));
      }
      this.props.push({
        kind,
        img,
        depth: (i / SCENERY_COUNT) * SCENERY_SPAN + Phaser.Math.Between(-40, 40),
        side: i % 2 === 0 ? -1 : 1,
        scale: 1,
      });
      // guarantee one intersection per span
      if (i === 5) {
        this.props[i].kind = 'cross';
        this.props[i].img?.setVisible(false);
      }
    }
    this.drawBase();
  }

  /** World-space road center for a depth (px traveled). */
  centerAtDepth(depth: number): number {
    return (
      GAME.width / 2 +
      46 * Math.sin(depth * 0.0011) +
      26 * Math.sin(depth * 0.0029 + 1.3)
    );
  }

  /** Road center under a screen-space y for the current distance. */
  centerAtScreenY(y: number): number {
    return this.centerAtDepth(this.distance + GAME.height - y);
  }

  /** Lane bounds (left/right x) at the car's typical depth; allows riding the shoulder. */
  boundsAtCar(y: number): { left: number; right: number } {
    const cx = this.centerAtScreenY(y);
    const half = ROAD.halfWidth + 10;
    return { left: cx - half, right: cx + half };
  }

  update(delta: number, speed: number): void {
    this.distance += speed * (delta / 1000);
    this.drawRoad();
    for (const prop of this.props) {
      const y = GAME.height + this.distance - prop.depth;
      if (y > GAME.height + 140) {
        prop.depth += SCENERY_SPAN;
        continue;
      }
      if (!prop.img || !prop.img.visible) {
        continue;
      }
      const lateral = prop.side * (ROAD.halfWidth + 26 + ((prop.depth * 7) % 70));
      prop.img.setPosition(this.centerAtDepth(prop.depth) + lateral, y);
    }
  }

  private drawBase(): void {
    const g = this.g;
    g.fillStyle(0x6d6f4a);
    g.fillRect(0, 0, GAME.width, GAME.height);
  }

  private drawRoad(): void {
    const g = this.g;
    g.clear();
    // arid ground
    g.fillStyle(0x6d6f4a);
    g.fillRect(0, 0, GAME.width, GAME.height);
    // dry patches for texture
    g.fillStyle(0x64683f, 0.6);
    for (let i = 0; i < 10; i += 1) {
      const px = (i * 97 + Math.floor(this.distance / 40) * 31) % GAME.width;
      const py = (i * 173 + Math.floor(this.distance / 55) * 17) % GAME.height;
      g.fillRect(px, py, 26, 14);
    }

    // road polygon sampled along the curve
    const step = 14;
    const leftPts: Phaser.Math.Vector2[] = [];
    const rightPts: Phaser.Math.Vector2[] = [];
    for (let y = -20; y <= GAME.height + 20; y += step) {
      const cx = this.centerAtScreenY(y);
      leftPts.push(new Phaser.Math.Vector2(cx - ROAD.halfWidth, y));
      rightPts.push(new Phaser.Math.Vector2(cx + ROAD.halfWidth, y));
    }
    const road = [...leftPts, ...rightPts.reverse()];
    g.fillStyle(0x3c3c42);
    g.fillPoints(road, true);

    // shoulder edges
    g.lineStyle(4, 0x8a8578, 0.8);
    g.strokePoints(leftPts, false);
    g.strokePoints(rightPts, false);

    // faded center dashes following the curve
    g.lineStyle(3, 0xd8d2c8, 0.5);
    for (let y = 0; y < GAME.height; y += 44) {
      const d = this.distance + GAME.height - y;
      const cx = this.centerAtDepth(d);
      const cx2 = this.centerAtDepth(d - 30);
      g.lineBetween(cx, y, cx2, y + 30);
    }

    // cross streets
    for (const prop of this.props) {
      if (prop.kind !== 'cross' || !prop.img) {
        continue;
      }
      const y = GAME.height + this.distance - prop.depth;
      if (y < -80 || y > GAME.height + 80) {
        continue;
      }
      g.fillStyle(0x33333a);
      g.fillRect(0, y - 34, GAME.width, 68);
      g.lineStyle(2, 0xd8d2c8, 0.35);
      for (let x = 10; x < GAME.width; x += 26) {
        g.lineBetween(x, y - 34, x, y + 34);
      }
    }
  }
}
