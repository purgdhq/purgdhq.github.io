import type { Letters } from './letters';
import type { Pointer } from './pointer';

interface Shape {
  /** Cells per millisecond. */
  speed: number;
  /** In cells: how wide the ring is, and how far it runs before it is gone. */
  width: number;
  reach: number;
}

/** A ring that runs over a picture from where someone clicked. */
export class Ripple {
  private center: [x: number, y: number] | null = null;
  private startedAt = 0;

  constructor(
    private readonly letters: Letters,
    private readonly pointer: Pointer,
    private readonly shape: Shape,
  ) {}

  start(now: number): void {
    this.center = this.pointer.at;
    this.startedAt = now;
  }

  stop(): void {
    this.center = null;
  }

  isRunning(now: number): boolean {
    return this.center !== null && this.radius(now) <= this.shape.reach;
  }

  /** How strong it is at a cell, 0 to 1. */
  strength(now: number, x: number, y: number): number {
    if (!this.center) return 0;
    const { width, reach } = this.shape;
    const radius = this.radius(now);
    const distance = Math.hypot(x - this.center[0], (y - this.center[1]) * this.letters.ratio);
    return Math.max(0, 1 - Math.abs(distance - radius) / width) * Math.max(0, 1 - radius / reach);
  }

  private radius(now: number): number {
    return (now - this.startedAt) * this.shape.speed;
  }
}
