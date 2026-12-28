import { DRIVE, DRIVE_COLS, DRIVE_ROWS } from '../../art/drive';
import { AMBER, GREEN, PALE, pathGlyph } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { hash } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';

const SETTLE_MS = 420;
const APPEAR_MS = 1600;

/** The open hard drive. Light goes round on its platter, and a click gives it a spin. */
export class Drive implements Picture {
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private light = 0;
  private spinSpeed = 0;
  private visibleRows = DRIVE_ROWS;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.letters = new Letters(canvas, DRIVE_COLS, 12.9 / 9.2);
    this.pointer = new Pointer(this.letters);
    canvas.addEventListener('click', () => this.spin());
  }

  spin(): void {
    this.spinSpeed = Math.min(1.5, this.spinSpeed + 1);
  }

  fit(): void {
    this.letters.fit();
    this.visibleRows = Math.round(this.canvas.clientHeight / this.letters.rowHeight);
  }

  draw(ms: number, elapsed: number): boolean {
    this.light += (elapsed / 700) * (1 + this.spinSpeed * 11);
    this.spinSpeed = this.spinSpeed < 0.01 ? 0 : this.spinSpeed * Math.exp(-elapsed / 1100);
    this.paint(ms);
    return this.spinSpeed > 0 || this.pointer.at !== null || ms < APPEAR_MS;
  }

  drawStill(): void {
    this.spinSpeed = 0;
    this.paint(1e6);
  }

  private paint(ms: number): void {
    const { letters, pointer, light } = this;
    const beat = Math.floor(ms / 120);
    const flicker = Math.floor(ms / 900) * 17;
    const spin = Math.min(1, this.spinSpeed);
    letters.clear();
    for (const cell of DRIVE) {
      const { x, y, luck, part } = cell;
      const appearsAt = (1 - y / DRIVE_ROWS) * 700 + luck * 350;
      if (y >= this.visibleRows || ms < appearsAt) continue;

      const isSettling = ms < appearsAt + SETTLE_MS;
      let { level } = cell;
      if (isSettling) {
        level = 2 + Math.floor(hash(x * 3 + beat, y) * 7);
      } else if (part === 'platter') {
        const shine = (0.75 + spin * 2) * Math.cos(2 * cell.angle - light);
        level = 8.45 - spin * 1.6 + shine + (luck - 0.5) * 0.4;
      }
      const glow = pointer.glow(x, y, 9);
      level = Math.min(9, level + glow * 5);

      const isBlurred = part === 'platter' && spin > 0.15;
      const isChanging = isSettling || glow > 0.3 || isBlurred || hash(x + flicker, y) < 0.02;
      const glyph = pathGlyph(x, y, isChanging ? beat : undefined);
      const color = part === 'arm' ? PALE : cell.isAmber ? AMBER : GREEN;
      if (level >= 7.5) letters.block(x, y, color, level >= 8.5 ? 1 : 0.8, glyph);
      else letters.letter(x, y, color, 0.2 + level * 0.11, glyph);
    }
    letters.show();
  }
}
