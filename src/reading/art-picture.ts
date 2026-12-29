import type { CellPicture } from '../art/cells';
import { CELL_RATIO } from '../art/number';
import { Painter } from '../art/painter';
import { AMBER, GREEN, INK, PALE } from '../engine/glyphs';
import { Letters } from '../engine/letters';
import { Pointer } from '../engine/pointer';
import { Ripple } from '../engine/ripple';
import type { Picture } from '../engine/stage';

/** The color of the letters, of the letters on blocks, and of a wave. */
const COLORS = {
  green: { ink: GREEN, paper: INK, wave: PALE },
  ink: { ink: INK, paper: GREEN, wave: PALE },
  pale: { ink: PALE, paper: INK, wave: AMBER },
};
export type ArtColor = keyof typeof COLORS;

const WAVE = { speed: 0.06, width: 5, reach: 90 };

/** A still picture made of letters. They light up near the pointer, and a click sends a wave over them. */
export class ArtPicture implements Picture {
  private readonly letters: Letters;
  private readonly painters: Record<ArtColor, Painter>;
  private readonly wave: Ripple;
  private now = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly art: CellPicture,
    private readonly color: () => ArtColor,
    /** Where a click starts a wave. */
    area: HTMLElement,
  ) {
    canvas.style.aspectRatio = `${art.cols} / ${art.rows * CELL_RATIO}`;
    this.letters = new Letters(canvas, art.cols, CELL_RATIO);
    const pointer = new Pointer(this.letters);
    this.wave = new Ripple(this.letters, pointer, WAVE);
    const createPainter = (name: ArtColor) => {
      const { ink, paper, wave } = COLORS[name];
      const painter = new Painter(this.letters, pointer, ink, paper);
      painter.wave = { ripple: this.wave, ink: wave };
      return painter;
    };
    this.painters = {
      green: createPainter('green'),
      ink: createPainter('ink'),
      pale: createPainter('pale'),
    };
    area.addEventListener('click', () => this.wave.start(this.now));
  }

  isVisible(): boolean {
    const { top, bottom, width } = this.canvas.getBoundingClientRect();
    return width > 0 && bottom > 0 && top < innerHeight;
  }

  fit(): void {
    this.letters.fit();
  }

  draw(ms: number): boolean {
    const { letters, art } = this;
    const painter = this.painters[this.color()];
    this.now = ms;
    painter.now = ms;
    letters.clear();
    painter.drawPicture(art.cells, art.rows, 0, 0, AMBER);
    letters.show();
    return this.wave.isRunning(ms);
  }

  drawStill(): void {
    this.wave.stop();
    this.draw(1e6);
  }
}
