import Phaser from 'phaser';
import { GAME, ROAD, TUNING } from '../config.ts';

/**
 * Static road plus recycled lane marks and shoulder posts.
 * Marks wrap to the top instead of being destroyed, same idea as a pool.
 */
export class RoadScroller {
  distance = 0;
  private readonly marks: Phaser.GameObjects.Rectangle[] = [];
  private readonly posts: Phaser.GameObjects.Rectangle[] = [];

  constructor(scene: Phaser.Scene) {
    const ground = scene.add.graphics();
    ground.fillStyle(0x1b4d2c);
    ground.fillRect(0, 0, GAME.width, GAME.height);
    ground.fillStyle(0x246338);
    ground.fillRect(0, 0, 18, GAME.height);
    ground.fillRect(GAME.width - 18, 0, 18, GAME.height);
    ground.fillStyle(0x3a2a22);
    ground.fillRect(ROAD.left - 14, 0, 14, GAME.height);
    ground.fillRect(ROAD.right, 0, 14, GAME.height);
    ground.fillStyle(0x2e2e32);
    ground.fillRect(ROAD.left, 0, ROAD.width, GAME.height);
    ground.fillStyle(0xf4f4f4);
    ground.fillRect(ROAD.left + 3, 0, 3, GAME.height);
    ground.fillRect(ROAD.right - 6, 0, 3, GAME.height);
    ground.setDepth(0);

    for (let i = 0; i < TUNING.laneMarkCount; i += 1) {
      const mark = scene.add.rectangle(
        GAME.width / 2,
        i * TUNING.laneMarkSpacing,
        8,
        36,
        0xf0c84a,
      );
      mark.setDepth(1);
      this.marks.push(mark);
    }

    for (let i = 0; i < TUNING.shoulderPostCount; i += 1) {
      const y = i * TUNING.shoulderPostSpacing;
      this.posts.push(this.makePost(scene, ROAD.left - 8, y));
      this.posts.push(this.makePost(scene, ROAD.right + 8, y));
    }
  }

  update(delta: number, speed: number): void {
    const dy = speed * (delta / 1000);
    this.distance += dy;
    const markSpan = TUNING.laneMarkCount * TUNING.laneMarkSpacing;
    const postSpan = TUNING.shoulderPostCount * TUNING.shoulderPostSpacing;

    for (const mark of this.marks) {
      mark.y += dy;
      if (mark.y > GAME.height + 20) {
        mark.y -= markSpan;
      }
    }

    for (const post of this.posts) {
      post.y += dy;
      if (post.y > GAME.height + 16) {
        post.y -= postSpan;
      }
    }
  }

  private makePost(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Rectangle {
    const post = scene.add.rectangle(x, y, 4, 16, 0xd8d2c8);
    post.setDepth(1);
    return post;
  }
}
