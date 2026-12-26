import type Phaser from 'phaser';

type Poolable = Phaser.GameObjects.GameObject & {
  setActive(value: boolean): Poolable;
  setVisible(value: boolean): Poolable;
};

/**
 * Fixed-size pool. Objects are created once, then flipped active/visible
 * instead of allocating during gameplay (keeps GC and heat down on phones).
 */
export class ObjectPool<T extends Poolable> {
  private readonly factory: () => T;
  private readonly free: T[] = [];
  private readonly all: T[] = [];

  constructor(factory: () => T, size: number) {
    this.factory = factory;
    for (let i = 0; i < size; i += 1) {
      const obj = this.factory();
      obj.setActive(false).setVisible(false);
      this.free.push(obj);
      this.all.push(obj);
    }
  }

  acquire(): T | null {
    const obj = this.free.pop();
    if (!obj) {
      return null;
    }
    obj.setActive(true).setVisible(true);
    return obj;
  }

  release(obj: T): void {
    if (!obj.active) {
      return;
    }
    obj.setActive(false).setVisible(false);
    this.free.push(obj);
  }

  getAll(): readonly T[] {
    return this.all;
  }
}
