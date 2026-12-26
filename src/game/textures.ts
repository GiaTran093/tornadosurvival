import Phaser from 'phaser';

function stamp(scene: Phaser.Scene, key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void): void {
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/** Pixel sprites drawn at runtime so the MVP needs no image files. */
export function paintTextures(scene: Phaser.Scene): void {
  stamp(scene, 'car', 16, 24, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRect(0, 5, 3, 5);
    g.fillRect(13, 5, 3, 5);
    g.fillRect(0, 15, 3, 5);
    g.fillRect(13, 15, 3, 5);
    g.fillStyle(0xd62828);
    g.fillRect(3, 2, 10, 19);
    g.fillStyle(0x9ad7ee);
    g.fillRect(5, 5, 6, 5);
    g.fillStyle(0xf4d35e);
    g.fillRect(4, 19, 2, 2);
    g.fillRect(10, 19, 2, 2);
  });

  stamp(scene, 'rock', 14, 12, (g) => {
    g.fillStyle(0x6d7178);
    g.fillRect(2, 3, 10, 7);
    g.fillStyle(0x8b9098);
    g.fillRect(3, 1, 6, 4);
    g.fillStyle(0x4e545c);
    g.fillRect(1, 7, 4, 4);
    g.fillRect(8, 6, 5, 5);
    g.fillStyle(0xb7bcc4);
    g.fillRect(5, 3, 2, 2);
  });

  stamp(scene, 'wreck', 16, 24, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRect(0, 5, 3, 5);
    g.fillRect(13, 6, 3, 5);
    g.fillRect(0, 16, 3, 5);
    g.fillRect(13, 15, 3, 5);
    g.fillStyle(0x3d4c5c);
    g.fillRect(3, 3, 10, 18);
    g.fillStyle(0x243140);
    g.fillRect(5, 6, 6, 5);
    g.fillStyle(0xc44536);
    g.fillRect(4, 12, 8, 2);
    g.fillRect(7, 8, 2, 8);
    g.fillStyle(0xf4d35e);
    g.fillRect(4, 19, 2, 2);
  });
}
