import { DRIVE_COLS, DRIVE_ROWS } from '../../art/drive';
import { Painter } from '../../art/painter';
import { reducedMotion } from '../../engine/css';
import { Letters } from '../../engine/letters';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import type { Deck } from './deck';

/** The moment to show without animations: the first item is up and has its plain name. */
const STILL_MS = 55_000;
const SMALLEST_CELL = 3.9;
/** The drive with some room beside it. */
const FEWEST_COLS = DRIVE_COLS + 8;

/** What the pictures in the three cards share: their size, their colors and their clock. */
export abstract class StepPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  protected readonly card: HTMLElement;
  protected readonly letters: Letters;
  protected readonly pointer: Pointer;
  protected readonly painter: Painter;
  /** Bottom of the text in the card, in pixels. All three pictures start below the longest text. */
  protected textBottom = 0;

  constructor(
    private readonly deck: Deck,
    private readonly index: number,
    ink: number,
    paper: number,
  ) {
    this.card = deck.cards[index];
    this.canvas = this.card.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, DRIVE_COLS, 1.4);
    this.pointer = new Pointer(this.letters);
    this.painter = new Painter(this.letters, this.pointer, ink, paper);
    this.card.addEventListener('click', () => {
      this.handleClick();
      if (reducedMotion.matches) this.drawStill();
    });
  }

  protected abstract handleClick(): void;
  protected abstract paint(isStill: boolean): void;
  protected abstract advance(elapsed: number): boolean;
  /** `space` is how many rows there are below the text. */
  protected abstract place(textRows: number, space: number): void;

  protected get now(): number {
    return this.painter.now;
  }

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
    const colsToFit = (DRIVE_ROWS * letters.ratio * width) / Math.max(1, height - this.textBottom);
    letters.cols = Math.round(Math.max(FEWEST_COLS, Math.min(colsToFit, width / SMALLEST_CELL)));
    letters.fit();
    this.place(
      Math.ceil(this.textBottom / letters.rowHeight),
      (height - this.textBottom) / letters.rowHeight,
    );
  }

  draw(ms: number, elapsed: number): boolean {
    this.painter.now = ms - this.deck.delay(this.index);
    const isBusy = this.advance(elapsed);
    this.show(false);
    return isBusy || this.pointer.at !== null || ms < 3500;
  }

  drawStill(): void {
    this.painter.now = STILL_MS;
    this.show(true);
  }

  private show(isStill: boolean): void {
    this.letters.clear();
    this.paint(isStill);
    this.letters.show();
  }
}
