import { INK, pathGlyph } from '../engine/glyphs';
import type { Letters } from '../engine/letters';
import { hash } from '../engine/math';
import type { Pointer } from '../engine/pointer';
import type { Cell } from './cells';

const SETTLE_MS = 400;

/** Draws the cells of a picture: they appear one after the other, and light up near the pointer. */
export class Painter {
  /** Milliseconds since the picture started. */
  now = 0;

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
      const glow = this.pointer.glow(x, y, 10);
      const level = Math.min(9, cell.level + glow * 5);
      const glyph = this.glyphAt(cell, x, y, age, glow);
      if (cell.isAmber) this.drawCell(x, y, level, glyph, accent, INK);
      else this.drawCell(x, y, level, glyph);
    }
  }

  /** Milliseconds since a cell appeared, from the bottom of the picture up, each a little early or late. */
  ageOf({ y, luck }: Cell, pictureRows: number): number {
    return this.now - (1 - y / pictureRows) * 500 - luck * 300;
  }

  /** The letter at a cell. It changes while the cell appears, near the pointer, and now and then by itself. */
  glyphAt(cell: Cell, x: number, y: number, age: number, glow: number): number {
    const { now } = this;
    const flicker = Math.floor(now / 900) * 17;
    const isChanging = age < SETTLE_MS || glow > 0.4 || hash(cell.x + flicker, cell.y) < 0.02;
    return pathGlyph(x, y, isChanging ? Math.floor(now / 120) : undefined);
  }

  /** Bright cells are blocks, dark ones only a letter. */
  drawCell(
    x: number,
    y: number,
    level: number,
    glyph: number,
    ink = this.ink,
    paper = this.paper,
  ): void {
    if (level >= 7.5) {
      this.letters.block(x, y, ink, Math.min(1, 0.72 + (level - 7.5) * 0.2), glyph, paper);
    } else {
      this.letters.letter(x, y, ink, 0.16 + level * 0.1, glyph);
    }
  }
}
