import { DRIVE, DRIVE_ROWS, type DriveCell, onPlatter } from '../../art/drive';
import { AMBER, BLANK, GREEN, INK, PALE } from '../../engine/glyphs';
import { clamp, easeOut, hash, progress } from '../../engine/math';
import type { Deck } from './deck';
import { distanceIn, type Spot, spotAt, SPOTS, TouchedSpots } from './spots';
import { StepPicture } from './step-picture';

const DEGREES = 180 / Math.PI;
const TURN_MS = 9000;
/** Where the arm is, in degrees. */
const ARM_ANGLE = 48;
const GROW_MS = 1300;
const SHRINK_MS = 220;

/** A place on the platter while it turns. */
interface PlatterPoint {
  x: number;
  y: number;
  /** Where it lies on the platter itself, in degrees. */
  angle: number;
  spot: Spot | undefined;
  shine: number;
  /** How often it has passed the arm, from 0 to 2: things change on the first pass and change back on the second. */
  passes: number;
  /** Degrees since it passed the arm. */
  sinceArm: number;
}

/** A turning platter with things on it, which change where they pass the arm, under the pointer, and all at once on a click. */
abstract class PlatterPicture extends StepPicture {
  protected readonly touched = new TouchedSpots();
  private left = 0;
  private top = 0;
  private extraTurn = 0;
  private push = 0;

  /** Draws a place where something lies, or returns how bright the bare platter is there. */
  protected abstract drawSpot(
    x: number,
    y: number,
    point: PlatterPoint,
    glyph: number,
    isStill: boolean,
  ): number | null;
  /** Whether the pointer changes a spot when it is at this place on the platter. */
  protected abstract isTouching(spot: Spot, x: number, y: number, turn: number): boolean;
  protected abstract bareAlpha(point: PlatterPoint): number;
  protected abstract readonly armColor: number;
  protected abstract readonly bareLetterAlpha: number;

  protected place(textRows: number): void {
    const { cols } = this.letters;
    this.left = Math.round((cols - 81) * (cols > 81 ? 0.5 : 0.18));
    this.top = Math.max(textRows, this.letters.rows - DRIVE_ROWS);
  }

  protected handleClick(): void {
    this.push = 1;
    for (const spot of SPOTS) {
      if (this.touched.has(spot, this.now)) continue;
      this.touched.touch(spot, this.now + hash(spot.id, 5) * 900);
    }
  }

  protected advance(elapsed: number): boolean {
    this.extraTurn += elapsed * this.push * 1.25;
    this.push = this.push < 0.01 ? 0 : this.push * Math.exp(-elapsed / 800);
    return this.push > 0;
  }

  protected paint(isStill: boolean): void {
    const turn = (this.now * 360) / TURN_MS + this.extraTurn;
    this.touchUnderPointer(turn);
    for (const cell of DRIVE) this.paintCell(cell, turn, isStill);
  }

  private touchUnderPointer(turn: number): void {
    const { at } = this.pointer;
    if (!at) return;
    const { radius, angle } = onPlatter(at[0] - this.left, at[1] - this.top);
    const x = radius * Math.cos(angle - turn / DEGREES);
    const y = radius * Math.sin(angle - turn / DEGREES);
    for (const spot of SPOTS) {
      if (this.isTouching(spot, x, y, turn)) this.touched.touch(spot, this.now);
    }
  }

  private paintCell(cell: DriveCell, turn: number, isStill: boolean): void {
    const x = cell.x + this.left;
    const y = cell.y + this.top;
    const age = this.painter.ageOf(cell, DRIVE_ROWS);
    if (!this.letters.contains(x, y) || age < 0) return;

    const glow = this.pointer.glow(x, y, 10);
    const glyph = this.painter.glyphAt(cell, x, y, age, glow);
    if (cell.part === 'arm') {
      this.painter.drawCell(x, y, 9, glyph, this.armColor);
    } else if (cell.part === 'body') {
      const level = cell.isAmber ? 2 : Math.min(6, cell.level);
      this.painter.drawCell(x, y, Math.min(9, level + glow * 5), glyph);
    } else {
      this.paintPlatter(x, y, this.pointAt(cell, turn), glyph, isStill);
    }
  }

  private pointAt({ radius, angle }: DriveCell, turn: number): PlatterPoint {
    const ownAngle = (((angle * DEGREES - turn) % 360) + 360) % 360;
    const x = radius * Math.cos(ownAngle / DEGREES);
    const y = radius * Math.sin(ownAngle / DEGREES);
    const passes = this.passesAt(ownAngle, turn);
    return {
      x,
      y,
      angle: ownAngle,
      spot: spotAt(x, y),
      shine: 0.5 + 0.5 * Math.cos((2 * ownAngle) / DEGREES),
      passes,
      sinceArm: (passes % 1) * 360,
    };
  }

  protected passesAt(ownAngle: number, turn: number): number {
    return ((ownAngle + turn - ARM_ANGLE) / 360 + 40) % 2;
  }

  private paintPlatter(
    x: number,
    y: number,
    point: PlatterPoint,
    glyph: number,
    isStill: boolean,
  ): void {
    const alpha = point.spot ? this.drawSpot(x, y, point, glyph, isStill) : this.bareAlpha(point);
    if (alpha === null) return;
    this.letters.block(x, y, GREEN, alpha, BLANK);
    this.letters.letter(x, y, this.painter.ink, this.bareLetterAlpha, glyph);
  }
}

/** Step 1: things on the disk are found. */
export class ScanPicture extends PlatterPicture {
  protected readonly armColor = PALE;
  protected readonly bareLetterAlpha = 0.4;

  constructor(deck: Deck, index: number) {
    super(deck, index, GREEN, INK);
  }

  protected drawSpot(
    x: number,
    y: number,
    point: PlatterPoint,
    glyph: number,
    isStill: boolean,
  ): number | null {
    const isFound = point.passes < 1 || isStill || this.touched.has(point.spot!, this.now);
    if (!isFound) return 0.1;
    const color = point.spot!.isAmber ? AMBER : GREEN;
    this.painter.drawCell(x, y, 9, glyph, point.sinceArm < 14 ? PALE : color);
    return null;
  }

  protected isTouching(spot: Spot, x: number, y: number): boolean {
    return Math.hypot(x - spot.x, y - spot.y) < spot.size + 2.5;
  }

  protected bareAlpha({ shine }: PlatterPoint): number {
    return 0.24 + shine * 0.16;
  }
}

/** Step 3: the arm wipes the disk clean, except for the amber spot. Later the others grow back, one by one. */
export class CleanPicture extends PlatterPicture {
  protected readonly armColor = INK;
  protected readonly bareLetterAlpha = 0.45;
  /** What touches have left of each spot, 0 to 1. */
  private readonly untouched = SPOTS.map(() => 1);

  constructor(deck: Deck, index: number) {
    super(deck, index, INK, PALE);
  }

  protected drawSpot(
    x: number,
    y: number,
    point: PlatterPoint,
    glyph: number,
    isStill: boolean,
  ): number | null {
    const spot = point.spot!;
    if (spot.isAmber) {
      this.painter.drawCell(x, y, 8.9, glyph, AMBER, INK);
      return null;
    }
    const passes = point.passes + (spot.angle - point.angle) / 360;
    const isWiped = point.passes < 1 || isStill;
    if (isWiped || distanceIn(spot, point.x, point.y) >= this.grown(spot, passes)) {
      return this.bareAlpha(point);
    }
    this.painter.drawCell(x, y, 8.9, glyph);
    return null;
  }

  /** Only a spot that has fully grown can be wiped away, so that each gets to be seen. */
  protected isTouching(spot: Spot, x: number, y: number, turn: number): boolean {
    return distanceIn(spot, x, y) < 1 && this.grown(spot, this.passesAt(spot.angle, turn)) === 1;
  }

  protected advance(elapsed: number): boolean {
    for (const spot of SPOTS) {
      const change = this.touched.has(spot, this.now) ? -elapsed / SHRINK_MS : elapsed / GROW_MS;
      this.untouched[spot.id] = clamp(this.untouched[spot.id] + change);
    }
    return super.advance(elapsed);
  }

  /** How much of a spot there is, 0 to 1. */
  private grown(spot: Spot, passes: number): number {
    const sinceArm = progress(passes, 1.15 + hash(spot.id, 9) * 0.45, GROW_MS / TURN_MS);
    return easeOut(Math.min(sinceArm, this.untouched[spot.id]));
  }

  protected bareAlpha({ shine, sinceArm }: PlatterPoint): number {
    const justWiped = sinceArm < 90 ? (1 - sinceArm / 90) * 0.4 : 0;
    return Math.min(1, 0.5 + shine * 0.22 + justWiped);
  }
}
