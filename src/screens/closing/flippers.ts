import { easeInOut, progress } from '../../engine/math';

const FIRST_FOLD_AT = 2600;
const FOLD_MS = 950;
const OPENS_AT = 1600;
const OPEN_MS = 650;
const DONE_AT = OPENS_AT + OPEN_MS;
/** Rest between two folds: at least this long, and up to so much longer. */
const REST_MS = 1700;
const MORE_REST_MS = 4500;

/** When the flippers fold in and open again. By itself that is never twice at the same pace. */
export class Flippers {
  /** How many times they have folded. */
  folds = 0;
  private foldsAt = FIRST_FOLD_AT;
  private foldedAt = -Infinity;
  private pace = 1;
  private isAsked = false;

  /** Folds them as soon as they are open. */
  ask(): void {
    this.isAsked = true;
  }

  /** How far they are folded, 0 to 1. */
  foldedBy(now: number): number {
    if (!this.isMoving(now) && now >= FIRST_FOLD_AT && (this.isAsked || now >= this.foldsAt)) {
      this.start(now);
    }
    const t = this.time(now);
    if (t >= DONE_AT) return 0;
    return easeInOut(progress(t, 0, FOLD_MS)) - easeInOut(progress(t, OPENS_AT, OPEN_MS));
  }

  isMoving(now: number): boolean {
    return this.time(now) < DONE_AT;
  }

  private time(now: number): number {
    return (now - this.foldedAt) * this.pace;
  }

  private start(now: number): void {
    this.folds++;
    this.isAsked = false;
    this.foldedAt = now;
    this.pace = 0.8 + Math.random() * 0.4;
    this.foldsAt = now + DONE_AT / this.pace + REST_MS + Math.random() * MORE_REST_MS;
  }
}
