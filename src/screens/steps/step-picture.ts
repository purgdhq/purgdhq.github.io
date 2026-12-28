import type { Cell } from '../../art/cells';
import { DRIVE_ROWS } from '../../art/drive';
import { reducedMotion } from '../../engine/css';
import { pathGlyph } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { clamp, hash } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import type { Deck } from './deck';

/** The moment to show without animations: the first item is up and has its plain name. */
const STILL_MS = 55_000;
const SMALLEST_CELL = 3.9;
const SETTLE_MS = 400;

/** What the pictures in the three cards share: their size, their colors and their clock. */
export abstract class StepPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  protected readonly card: HTMLElement;
  protected readonly letters: Letters;
  protected readonly pointer: Pointer;
  protected rows = 1;
  /** Bottom of the text in the card, in pixels. All three pictures start below the longest text. */
  protected textBottom = 0;
  protected now = 0;

  constructor(
    private readonly deck: Deck,
    private readonly index: number,
    /** Color of the letters, and of the letters on blocks of that color. */
    protected readonly ink: number,
    protected readonly paper: number,
  ) {
    this.card = deck.cards[index];
    this.canvas = this.card.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, 81, 1.4);
    this.pointer = new Pointer(this.letters);
    this.card.addEventListener('click', () => {
      this.handleClick();
      if (reducedMotion.matches) this.drawStill();
    });
  }

  protected abstract handleClick(): void;
  protected abstract paint(isStill: boolean): void;
  protected abstract advance(elapsed: number): boolean;
  protected abstract place(textRows: number): void;

  isVisible(): boolean {
    return this.deck.isVisible(this.index);
  }

  fit(): void {
    const { letters } = this;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    this.textBottom = Math.max(
      ...this.deck.cards.map((card) => {
        const text = card.querySelector('p')!;
        return text.offsetTop + text.offsetHeight;
      }),
    );
    const colsForShape = clamp(81 - (0.79 - width / height) * 85, 64, 81);
    const colsToFit = (DRIVE_ROWS * letters.ratio * width) / Math.max(1, height - this.textBottom);
    letters.cols = Math.round(Math.max(colsForShape, Math.min(colsToFit, width / SMALLEST_CELL)));
    letters.fit();
    this.rows = Math.ceil(height / letters.rowHeight);
    this.place(Math.ceil(this.textBottom / letters.rowHeight));
  }

  draw(ms: number, elapsed: number): boolean {
    this.now = ms - this.deck.delay(this.index);
    const isBusy = this.advance(elapsed);
    this.show(false);
    return isBusy || this.pointer.at !== null || ms < 3500;
  }

  drawStill(): void {
    this.now = STILL_MS;
    this.show(true);
  }

  /** Milliseconds since a cell appeared, from the bottom of the picture up, each a little early or late. */
  protected ageOf({ y, luck }: Cell, pictureRows: number): number {
    return this.now - (1 - y / pictureRows) * 500 - luck * 300;
  }

  /** The letter at a cell. It changes while the cell appears, near the pointer, and now and then by itself. */
  protected glyphAt(cell: Cell, x: number, y: number, age: number, glow: number): number {
    const { now } = this;
    const flicker = Math.floor(now / 900) * 17;
    const isChanging = age < SETTLE_MS || glow > 0.4 || hash(cell.x + flicker, cell.y) < 0.02;
    return pathGlyph(x, y, isChanging ? Math.floor(now / 120) : undefined);
  }

  /** Bright cells are blocks, dark ones only a letter. */
  protected drawCell(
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

  private show(isStill: boolean): void {
    this.letters.clear();
    this.paint(isStill);
    this.letters.show();
  }
}
