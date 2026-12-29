import type { CellPicture } from '../../art/cells';
import { SMALL_WORD, WIDE_WORD } from '../../art/word';
import { cssLength } from '../../engine/css';
import { GREEN, INK, PALE, pathGlyph } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { hash } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import { Ripple } from '../../engine/ripple';
import type { Picture } from '../../engine/stage';

const STARTS_AT = 200;
const WRITE_MS = 1100;
const MOST_DELAY_MS = 450;
const SETTLE_MS = 400;
const DONE_AT = STARTS_AT + WRITE_MS + MOST_DELAY_MS + SETTLE_MS;
const WAVE = { speed: 0.11, width: 8.4, reach: 205 };
/** A cell is a block of the word from this level on. Below it, it is shadow. */
const BLOCK_LEVEL = 5;

/** The name in giant letters, written from left to right. The pointer turns it white, and a click sends a wave over it. */
export class WordPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly wave: Ripple;
  private word: CellPicture = WIDE_WORD;
  private now = 0;

  constructor(screen: HTMLElement) {
    this.canvas = screen.querySelector('canvas')!;
    this.letters = new Letters(this.canvas, WIDE_WORD.cols, 1.4);
    this.pointer = new Pointer(this.letters);
    this.wave = new Ripple(this.letters, this.pointer, WAVE);
    screen.addEventListener('click', (event) => {
      if (!(event.target as Element).closest('a')) this.wave.start(this.now);
    });
  }

  fit(): void {
    const { canvas, letters } = this;
    const cols = Math.round(canvas.clientWidth / cssLength(canvas, '--cell'));
    this.word = cols > SMALL_WORD.cols ? WIDE_WORD : SMALL_WORD;
    letters.cols = this.word.cols;
    letters.fit();
  }

  draw(ms: number): boolean {
    this.now = ms;
    this.paint();
    return ms < DONE_AT || this.wave.isRunning(ms) || this.pointer.at !== null;
  }

  drawStill(): void {
    this.now = 1e6;
    this.wave.stop();
    this.paint();
  }

  private paint(): void {
    const { letters, now, word } = this;
    const beat = Math.floor(now / 120);
    const flicker = Math.floor(now / 900) * 17;
    letters.clear();
    for (const { x, y, luck, level } of word.cells) {
      const age = now - STARTS_AT - (x / word.cols) * WRITE_MS - luck * MOST_DELAY_MS;
      if (age < 0) continue;
      const light = Math.max(this.wave.strength(now, x, y), this.pointer.glow(x, y, 13));
      const isChanging = age < SETTLE_MS || light > 0.2 || hash(x + flicker, y) < 0.03;
      const glyph = pathGlyph(x, y, isChanging ? beat : undefined);
      if (level < BLOCK_LEVEL) letters.letter(x, y, INK, 0.45 + light * 0.55, glyph);
      else if (light > 0.15 + luck * 0.3) letters.block(x, y, PALE, 1, glyph, INK);
      else letters.block(x, y, INK, 1 - luck * 0.16, glyph, GREEN);
    }
    letters.show();
  }
}
