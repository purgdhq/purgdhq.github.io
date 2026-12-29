import { INK, isFlickering, pathGlyph } from '../engine/glyphs';
import type { Letters } from '../engine/letters';
import type { Pointer } from '../engine/pointer';
import type { Ripple } from '../engine/ripple';
import { BLOCK_LEVEL, type Cell, FRAMED_LEVEL } from './cells';

const SETTLE_MS = 400;

/** Draws the cells of a picture: they appear one after the other, and light up near the pointer. */
export class Painter {
  /** Milliseconds since the picture started. */
  now = 0;
  /** Turns the cells that it runs over into blocks of this color. */
  wave: { ripple: Ripple; ink: number } | null = null;

  constructor(
    private readonly letters: Letters,
    private readonly pointer: Pointer,
    /** Color of the letters, and of the letters on blocks of that color. */
    readonly ink: number,
    private readonly paper: number,
  ) {}

  /** Draws a whole picture. Its amber cells get the color `accent`. */
  drawPicture(cells: Cell[], pictureRows: number, left: number, top: number, accent: number): void {
    for (const cell of cells) {
      const x = cell.x + left;
      const y = cell.y + top;
      const age = this.ageOf(cell, pictureRows);
      if (!this.letters.contains(x, y) || age < 0) continue;
      const glow = this.pointer.glow(x, y, 8);
      const level = Math.min(9, cell.level + glow * 5);
      const glyph = this.glyphAt(cell, x, y, age, glow);
      if (this.isInWave(cell, x, y)) this.drawCell(x, y, BLOCK_LEVEL, glyph, this.wave!.ink, INK);
      else if (cell.isAmber) this.drawCell(x, y, level, glyph, accent, INK);
      else this.drawCell(x, y, level, glyph);
    }
  }

  private isInWave({ luck }: Cell, x: number, y: number): boolean {
    return this.wave !== null && this.wave.ripple.strength(this.now, x, y) > 0.15 + luck * 0.3;
  }

  /** Milliseconds since a cell appeared, from the bottom of the picture up, each a little early or late. */
  ageOf({ y, luck }: Cell, pictureRows: number): number {
    return this.now - (1 - y / pictureRows) * 500 - luck * 300;
  }

  /** The letter at a cell. It changes while the cell appears, near the pointer, and now and then by itself. */
  glyphAt(cell: Cell, x: number, y: number, age: number, glow: number): number {
    const { now } = this;
    const isChanging = age < SETTLE_MS || glow > 0.4 || isFlickering(cell.x, cell.y, now, 0.02);
    return pathGlyph(x, y, now, isChanging);
  }

  /** Bright cells are blocks, their edges at a shadow have a frame, and dark ones are only a letter. */
  drawCell(
    x: number,
    y: number,
    level: number,
    glyph: number,
    ink = this.ink,
    paper = this.paper,
  ): void {
    if (level >= BLOCK_LEVEL) this.letters.block(x, y, ink, 1, glyph, paper);
    else if (level >= FRAMED_LEVEL) this.letters.box(x, y, ink, 1, glyph);
    else this.letters.letter(x, y, ink, 0.2 + level * 0.11, glyph);
  }
}
