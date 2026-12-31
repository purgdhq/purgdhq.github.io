import { BOT } from '../../art/bot';
import { CELL_RATIO } from '../../art/number';
import { Painter } from '../../art/painter';
import { beatAt, GREEN, INK, PALE } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { hash } from '../../engine/math';
import { Pointer } from '../../engine/pointer';
import { Ripple } from '../../engine/ripple';
import type { Picture } from '../../engine/stage';

const WAVE = { speed: 0.06, width: 5, reach: 90 };
/** Once the bot is there, it glitches for a moment every few seconds. */
const GLITCH = { first: 1200, every: 4200, duration: 360 };
/** While it does, strips of this many rows slip sideways. */
const STRIP_ROWS = 4;
const MOST_SLIP = 4;

const STRIPS = Array.from({ length: Math.ceil(BOT.rows / STRIP_ROWS) }, (_, i) =>
  BOT.cells.filter(({ y }) => Math.floor(y / STRIP_ROWS) === i),
);

/** The bot of Claude Code, made of letters. They light up near the pointer, and a click sends a wave over them. */
export class BotPicture implements Picture {
  private readonly letters: Letters;
  private readonly wave: Ripple;
  private readonly painter: Painter;
  private readonly glitchPainter: Painter;
  private now = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.style.aspectRatio = `${BOT.cols} / ${BOT.rows * CELL_RATIO}`;
    this.letters = new Letters(canvas, BOT.cols, CELL_RATIO);
    const pointer = new Pointer(this.letters);
    this.wave = new Ripple(this.letters, pointer, WAVE);
    this.painter = new Painter(this.letters, pointer, GREEN, INK);
    this.painter.wave = { ripple: this.wave, ink: PALE };
    this.glitchPainter = new Painter(this.letters, pointer, PALE, INK);
    canvas.addEventListener('click', () => this.wave.start(this.now));
  }

  isVisible(): boolean {
    return this.canvas.clientWidth > 0;
  }

  fit(): void {
    this.letters.fit();
  }

  draw(ms: number): boolean {
    this.now = ms;
    const sinceGlitch = (ms - GLITCH.first) % GLITCH.every;
    const isGlitching = ms >= GLITCH.first && sinceGlitch < GLITCH.duration;
    this.letters.clear();
    STRIPS.forEach((cells, i) => {
      const luck = isGlitching ? hash(beatAt(ms), i) : 0.5;
      const painter = luck > 0.8 ? this.glitchPainter : this.painter;
      painter.now = ms;
      painter.drawPicture(cells, BOT.rows, Math.round((luck * 2 - 1) * MOST_SLIP), 0, GREEN);
    });
    this.letters.show();
    return this.wave.isRunning(ms);
  }

  drawStill(): void {
    this.wave.stop();
    // Between two glitches.
    this.draw(GLITCH.first + GLITCH.every - 1);
  }
}
