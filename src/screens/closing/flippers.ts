import { between, easeInOut, progress, randomWait } from '../../engine/math';

const FIRST_FOLD_AT = 2600;
const FOLD_MS = 1500;
const OPENS_AT = 2300;
const OPEN_MS = 1200;
const DONE_AT = OPENS_AT + OPEN_MS;
/** A flutter: a few quick beats, not all the way. */
const FLUTTER_MS = 1300;
const BEATS = 3;
const BEAT = 0.3;

/** The rest between two folds. */
const SHORTEST_REST_MS = 2200;
const AVERAGE_MORE_REST_MS = 4000;
const MOST_MORE_REST_MS = 12000;

const rest = () => SHORTEST_REST_MS + randomWait(AVERAGE_MORE_REST_MS, MOST_MORE_REST_MS);

/** When the flippers fold in and open again. By itself that is never twice at the same pace. */
export class Flippers {
  private foldsAt = FIRST_FOLD_AT + rest();
  private foldedAt = -Infinity;
  private pace = 1;
  private isAsked = false;
  private fluttersAt = -Infinity;

  /** Folds them as soon as they are open. */
  ask(): void {
    this.isAsked = true;
  }

  /** Beats them quickly, and then folds them. */
  flutter(now: number): void {
    if (this.isMoving(now)) return;
    this.fluttersAt = now;
    this.isAsked = true;
  }

  /** How far they are folded, 0 to 1. By themselves they only fold when there is something to sweep. */
  foldedBy(now: number, hasWork: boolean): number {
    const fluttered = progress(now, this.fluttersAt, FLUTTER_MS);
    if (fluttered < 1) {
      const beat = (1 - Math.cos(fluttered * BEATS * Math.PI * 2)) / 2;
      return beat * BEAT;
    }
    const wantsTo = this.isAsked || (hasWork && now >= this.foldsAt);
    if (wantsTo && !this.isMoving(now) && now >= FIRST_FOLD_AT) this.start(now);
    const t = this.time(now);
    if (t >= DONE_AT) return 0;
    return easeInOut(progress(t, 0, FOLD_MS)) - easeInOut(progress(t, OPENS_AT, OPEN_MS));
  }

  isMoving(now: number): boolean {
    return this.time(now) < DONE_AT || now < this.fluttersAt + FLUTTER_MS;
  }

  private time(now: number): number {
    return (now - this.foldedAt) * this.pace;
  }

  private start(now: number): void {
    this.isAsked = false;
    this.foldedAt = now;
    this.pace = between(0.8, 1.15);
    this.foldsAt = now + DONE_AT / this.pace + rest();
  }
}
