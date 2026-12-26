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
  // Small 5-seat sedan, top-down cutaway: cabin left open so modules show.
  stamp(scene, 'carTop', 22, 38, (g) => {
    // wheels
    g.fillStyle(0x1a1a1a);
    g.fillRect(0, 4, 4, 8);
    g.fillRect(18, 4, 4, 8);
    g.fillRect(0, 26, 4, 8);
    g.fillRect(18, 26, 4, 8);
    g.fillStyle(0x6d7178);
    g.fillRect(1, 6, 2, 4);
    g.fillRect(19, 6, 2, 4);
    g.fillRect(1, 28, 2, 4);
    g.fillRect(19, 28, 2, 4);
    // body shell: hood + trunk solid, cabin open
    g.fillStyle(0x4a6fa5);
    g.fillRect(1, 0, 20, 13);
    g.fillRect(1, 25, 20, 13);
    g.fillStyle(0x5d84bd);
    g.fillRect(2, 1, 18, 11);
    g.fillRect(2, 26, 18, 11);
    // pillars around the open cabin
    g.fillStyle(0x4a6fa5);
    g.fillRect(1, 13, 4, 12);
    g.fillRect(17, 13, 4, 12);
    // interior floor visible through the cutaway
    g.fillStyle(0x3a3f4a);
    g.fillRect(5, 13, 12, 12);
    // windshield header + rear window header
    g.fillStyle(0x9ad7ee);
    g.fillRect(6, 12, 10, 2);
    g.fillRect(6, 24, 10, 2);
    // lights
    g.fillStyle(0xf4d35e);
    g.fillRect(3, 1, 3, 2);
    g.fillRect(16, 1, 3, 2);
    g.fillStyle(0xc44536);
    g.fillRect(4, 36, 3, 2);
    g.fillRect(15, 36, 3, 2);
  });

  // Mini side-view sedan for the top bar damage model.
  stamp(scene, 'carMini', 46, 26, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRect(5, 17, 9, 8);
    g.fillRect(32, 17, 9, 8);
    g.fillStyle(0x6d7178);
    g.fillRect(7, 19, 5, 4);
    g.fillRect(34, 19, 5, 4);
    g.fillStyle(0x4a6fa5);
    g.fillRect(1, 8, 44, 10);
    g.fillRect(9, 3, 26, 6);
    g.fillStyle(0x5d84bd);
    g.fillRect(2, 9, 42, 8);
    g.fillStyle(0x9ad7ee);
    g.fillRect(12, 4, 7, 4);
    g.fillRect(22, 4, 8, 4);
    g.fillStyle(0xf4d35e);
    g.fillRect(43, 10, 2, 3);
    g.fillStyle(0xc44536);
    g.fillRect(1, 10, 2, 4);
    g.fillStyle(0x3a3f4a);
    g.fillRect(15, 17, 15, 3);
  });

  // On-foot survivor, top-down — 28x36, body parts kept in separate
  // zones so hitboxes (head/torso/arms/legs) can be defined in data.
  // See objects/BodyParts.ts for the matching PART_RECTS.
  stamp(scene, 'player', 28, 36, (g) => {
    // legs + boots
    g.fillStyle(0x2b2b30);
    g.fillRect(9, 24, 5, 11);
    g.fillRect(14, 24, 5, 11);
    g.fillStyle(0x1c1c22);
    g.fillRect(9, 32, 5, 3);
    g.fillRect(14, 32, 5, 3);
    // arms
    g.fillStyle(0x6d4a3a);
    g.fillRect(3, 11, 5, 15);
    g.fillRect(20, 11, 5, 15);
    g.fillStyle(0xd9a066);
    g.fillRect(3, 23, 5, 3);
    g.fillRect(20, 23, 5, 3);
    // torso / jacket
    g.fillStyle(0x8a4a3a);
    g.fillRect(8, 10, 12, 15);
    g.fillStyle(0x6d3a2d);
    g.fillRect(8, 10, 12, 3);
    g.fillRect(13, 10, 2, 15); // zipper line
    g.fillStyle(0x5d8a4a); // backpack strap
    g.fillRect(11, 12, 2, 11);
    g.fillRect(15, 12, 2, 11);
    // head + hair + face hint
    g.fillStyle(0xd9a066);
    g.fillRect(9, 0, 10, 10);
    g.fillStyle(0x4a3226);
    g.fillRect(9, 0, 10, 4);
    g.fillRect(9, 1, 2, 6);
    g.fillRect(17, 1, 2, 6);
    g.fillStyle(0x2b2b30); // eyes
    g.fillRect(12, 6, 1, 2);
    g.fillRect(15, 6, 1, 2);
  });

  // Lootable container
  stamp(scene, 'crate', 14, 12, (g) => {
    g.fillStyle(0x7a5a34);
    g.fillRect(0, 0, 14, 12);
    g.fillStyle(0x9a7444);
    g.fillRect(1, 1, 12, 10);
    g.fillStyle(0x5d4426);
    g.fillRect(0, 5, 14, 2);
    g.fillRect(6, 0, 2, 12);
    g.fillStyle(0xf4d35e);
    g.fillRect(5, 4, 4, 4);
  });

  // POI buildings
  stamp(scene, 'bldgShop', 72, 56, (g) => {
    g.fillStyle(0x6d6353);
    g.fillRect(0, 10, 72, 46);
    g.fillStyle(0x8a7f68);
    g.fillRect(0, 0, 72, 12);
    g.fillStyle(0x4a4238);
    g.fillRect(0, 52, 72, 4);
    g.fillStyle(0x2c2c30);
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(6 + i * 16, 18, 10, 12);
    }
    g.fillStyle(0x9ad7ee, 0.7);
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(7 + i * 16, 19, 8, 5);
    }
    g.fillStyle(0x3d3830);
    g.fillRect(30, 36, 12, 16);
  });

  stamp(scene, 'bldgPolice', 64, 52, (g) => {
    g.fillStyle(0x4a5568);
    g.fillRect(0, 12, 64, 40);
    g.fillStyle(0x5d6b80);
    g.fillRect(0, 2, 64, 12);
    g.fillStyle(0x2c2c30);
    g.fillRect(28, 22, 8, 18);
    g.fillStyle(0xf4d35e);
    g.fillRect(30, 4, 4, 6);
    g.fillRect(14, 20, 10, 10);
    g.fillRect(40, 20, 10, 10);
    g.fillStyle(0x9ad7ee, 0.6);
    g.fillRect(15, 21, 8, 4);
    g.fillRect(41, 21, 8, 4);
  });

  stamp(scene, 'bldgGas', 56, 44, (g) => {
    g.fillStyle(0x8a8578);
    g.fillRect(0, 14, 56, 30);
    g.fillStyle(0xa89f8a);
    g.fillRect(0, 4, 56, 12);
    g.fillStyle(0xc44536);
    g.fillRect(6, 8, 12, 6);
    g.fillStyle(0xf4f4f4);
    g.fillRect(8, 10, 8, 2);
    g.fillStyle(0x3d3830);
    g.fillRect(24, 26, 10, 18);
    g.fillStyle(0x6d7178);
    g.fillRect(40, 20, 10, 8);
    g.fillRect(40, 30, 10, 8);
  });

  stamp(scene, 'bldgBarn', 64, 48, (g) => {
    g.fillStyle(0x7a4a2b);
    g.fillRect(0, 14, 64, 34);
    g.fillStyle(0x8a5a35);
    g.fillRect(4, 4, 56, 12);
    g.fillStyle(0x5d3a20);
    g.fillRect(0, 44, 64, 4);
    g.fillStyle(0x3d2a18);
    g.fillRect(26, 26, 12, 22);
    g.fillStyle(0x9a7444);
    g.fillRect(8, 20, 10, 8);
    g.fillRect(46, 20, 10, 8);
  });

  // Gas station props
  stamp(scene, 'gasPump', 14, 20, (g) => {
    g.fillStyle(0x8a2f27);
    g.fillRect(2, 0, 10, 20);
    g.fillStyle(0xd9d9d9);
    g.fillRect(4, 2, 6, 6);
    g.fillStyle(0xf4d35e);
    g.fillRect(4, 10, 6, 3);
    g.fillStyle(0x3d3830);
    g.fillRect(1, 18, 12, 2);
  });

  stamp(scene, 'canopy', 96, 44, (g) => {
    g.fillStyle(0x8a2f27);
    g.fillRect(0, 0, 96, 10);
    g.fillStyle(0xd9d9d9);
    g.fillRect(0, 10, 96, 3);
    g.fillStyle(0x55585e);
    g.fillRect(8, 13, 5, 31);
    g.fillRect(83, 13, 5, 31);
    g.fillStyle(0xf4d35e, 0.8);
    g.fillRect(20, 4, 12, 3);
    g.fillRect(64, 4, 12, 3);
  });

  stamp(scene, 'wreckCar', 36, 22, (g) => {
    g.fillStyle(0x3a2f28);
    g.fillRect(2, 6, 30, 12);
    g.fillStyle(0x2c241e);
    g.fillRect(8, 0, 18, 8);
    g.fillStyle(0x1c1c22);
    g.fillRect(4, 8, 8, 8);
    g.fillRect(22, 8, 8, 8);
    g.fillStyle(0x6d7178);
    g.fillRect(6, 4, 6, 3);
    g.fillStyle(0xe07b39, 0.5);
    g.fillRect(14, 12, 5, 4);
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
}
