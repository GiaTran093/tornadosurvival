import Phaser from 'phaser';

function stamp(scene: Phaser.Scene, key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/** Pixel sprites drawn at runtime so the game needs no image files. */
export function paintTextures(scene: Phaser.Scene): void {
  // Player car, top-down cutaway: roof/cabin left open so the module grid shows.
  stamp(scene, 'carTop', 26, 44, (g) => {
    // wheels
    g.fillStyle(0x1a1a1a);
    g.fillRect(0, 4, 4, 9);
    g.fillRect(22, 4, 4, 9);
    g.fillRect(0, 31, 4, 9);
    g.fillRect(22, 31, 4, 9);
    g.fillStyle(0x6d7178);
    g.fillRect(1, 6, 2, 5);
    g.fillRect(23, 6, 2, 5);
    g.fillRect(1, 33, 2, 5);
    g.fillRect(23, 33, 2, 5);
    // body shell: hood + trunk solid, cabin open
    g.fillStyle(0x8a4a3a);
    g.fillRect(1, 0, 24, 15);
    g.fillRect(1, 29, 24, 15);
    g.fillStyle(0xa85b32);
    g.fillRect(2, 1, 22, 13);
    g.fillRect(2, 30, 22, 13);
    // pillars around the open cabin
    g.fillStyle(0x8a4a3a);
    g.fillRect(1, 15, 4, 14);
    g.fillRect(21, 15, 4, 14);
    // interior floor visible through the cutaway
    g.fillStyle(0x3a3f4a);
    g.fillRect(5, 15, 16, 14);
    // windshield header + rear window header
    g.fillStyle(0x9ad7ee);
    g.fillRect(6, 13, 14, 2);
    g.fillRect(6, 29, 14, 2);
    // lights
    g.fillStyle(0xf4d35e);
    g.fillRect(3, 1, 3, 2);
    g.fillRect(20, 1, 3, 2);
    g.fillStyle(0xc44536);
    g.fillRect(4, 42, 4, 2);
    g.fillRect(18, 42, 4, 2);
  });

  // Mini side-view car for the top bar damage model.
  stamp(scene, 'carMini', 46, 26, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRect(4, 17, 9, 8);
    g.fillRect(33, 17, 9, 8);
    g.fillStyle(0x6d7178);
    g.fillRect(6, 19, 5, 4);
    g.fillRect(35, 19, 5, 4);
    g.fillStyle(0x8a4a3a);
    g.fillRect(1, 8, 44, 10);
    g.fillRect(10, 3, 24, 6);
    g.fillStyle(0xa85b32);
    g.fillRect(2, 9, 42, 8);
    g.fillStyle(0x9ad7ee);
    g.fillRect(12, 4, 8, 4);
    g.fillRect(24, 4, 8, 4);
    g.fillStyle(0xf4d35e);
    g.fillRect(43, 10, 2, 3);
    g.fillStyle(0xc44536);
    g.fillRect(1, 10, 2, 4);
    g.fillStyle(0x3a3f4a);
    g.fillRect(14, 17, 16, 3);
  });

  // Hazards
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

  // Scenery: ruined buildings and street props (post-climate-change vibes)
  stamp(scene, 'building', 44, 64, (g) => {
    g.fillStyle(0x5d5648);
    g.fillRect(0, 8, 44, 56);
    g.fillStyle(0x6d6353);
    g.fillRect(2, 0, 40, 10);
    g.fillStyle(0x4a4238);
    g.fillRect(0, 60, 44, 4);
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const wx = 5 + c * 13;
        const wy = 14 + r * 12;
        g.fillStyle((r + c) % 3 === 0 ? 0x2c2c30 : 0x8a7f68, 0.9);
        g.fillRect(wx, wy, 8, 7);
      }
    }
    g.fillStyle(0x3d3830);
    g.fillRect(16, 46, 12, 18);
  });

  stamp(scene, 'ruin', 28, 22, (g) => {
    g.fillStyle(0x6d6353);
    g.fillRect(2, 8, 10, 12);
    g.fillRect(14, 4, 8, 16);
    g.fillRect(20, 12, 6, 8);
    g.fillStyle(0x8a7f68);
    g.fillRect(4, 6, 6, 4);
    g.fillRect(16, 3, 5, 3);
    g.fillStyle(0x4a4238);
    g.fillRect(0, 18, 28, 3);
  });

  stamp(scene, 'pole', 6, 22, (g) => {
    g.fillStyle(0x4a4238);
    g.fillRect(2, 0, 2, 22);
    g.fillRect(0, 3, 6, 2);
    g.fillRect(1, 9, 4, 2);
    g.fillStyle(0x2c2c30);
    g.fillRect(1, 4, 2, 1);
  });

  stamp(scene, 'deadTree', 18, 26, (g) => {
    g.fillStyle(0x4a4238);
    g.fillRect(8, 8, 3, 18);
    g.fillRect(3, 4, 3, 8);
    g.fillRect(12, 2, 3, 10);
    g.fillRect(1, 6, 4, 2);
    g.fillRect(13, 5, 4, 2);
    g.fillStyle(0x5d5648);
    g.fillRect(7, 24, 5, 2);
  });

  stamp(scene, 'wreckProp', 20, 32, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRect(0, 8, 4, 7);
    g.fillRect(16, 9, 4, 7);
    g.fillRect(0, 20, 4, 7);
    g.fillRect(16, 19, 4, 7);
    g.fillStyle(0x4a5a66);
    g.fillRect(3, 5, 14, 22);
    g.fillStyle(0x33404a);
    g.fillRect(5, 8, 10, 6);
    g.fillStyle(0x6d6353);
    g.fillRect(6, 16, 8, 3);
    g.fillStyle(0xc44536);
    g.fillRect(7, 12, 6, 2);
  });

  stamp(scene, 'canister', 8, 12, (g) => {
    g.fillStyle(0xc44536);
    g.fillRect(1, 3, 6, 9);
    g.fillStyle(0xf4d35e);
    g.fillRect(2, 1, 4, 2);
    g.fillStyle(0xf4f4f4);
    g.fillRect(2, 6, 4, 3);
  });
}
