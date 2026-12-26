/**
 * Body-part hitboxes for the survivor sprite ('player', 28x36 texture px).
 * Data-driven on purpose: combat / dismemberment / status effects later
 * only need to read PART_RECTS — reskinning the texture means updating
 * this table, not the gameplay code.
 */
export type BodyPart = 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR';

export interface PartRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PLAYER_TEX_W = 28;
export const PLAYER_TEX_H = 36;

/** Rects in texture pixel space (top-left origin, character facing up). */
export const PART_RECTS: Record<BodyPart, PartRect> = {
  head: { x: 9, y: 0, w: 10, h: 10 },
  torso: { x: 8, y: 10, w: 12, h: 15 },
  armL: { x: 3, y: 11, w: 5, h: 15 },
  armR: { x: 20, y: 11, w: 5, h: 15 },
  legL: { x: 9, y: 24, w: 5, h: 11 },
  legR: { x: 14, y: 24, w: 5, h: 11 },
};

export const BODY_PARTS = Object.keys(PART_RECTS) as BodyPart[];

/** World point -> body part, given the sprite's transform. */
export function bodyPartAt(
  spriteX: number,
  spriteY: number,
  scaleX: number,
  scaleY: number,
  flipX: boolean,
  worldX: number,
  worldY: number,
): BodyPart | null {
  // world offset -> texture px (sprite origin is center, scale applied)
  let tx = (worldX - spriteX) / scaleX + PLAYER_TEX_W / 2;
  const ty = (worldY - spriteY) / scaleY + PLAYER_TEX_H / 2;
  if (flipX) {
    tx = PLAYER_TEX_W - tx;
  }
  for (const part of BODY_PARTS) {
    const r = PART_RECTS[part];
    if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) {
      return part;
    }
  }
  return null;
}
