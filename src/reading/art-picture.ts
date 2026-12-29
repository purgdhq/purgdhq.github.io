import type { CellPicture } from '../art/cells';
import { CELL_RATIO } from '../art/number';
import { Painter } from '../art/painter';
import { AMBER, GREEN, INK, PALE } from '../engine/glyphs';
import { Letters } from '../engine/letters';
import { Pointer } from '../engine/pointer';
import type { Picture } from '../engine/stage';

/** The color of the letters, and of the letters on blocks. */
const COLORS = {
  green: { ink: GREEN, paper: INK },
  ink: { ink: INK, paper: GREEN },
  pale: { ink: PALE, paper: INK },
};
export type ArtColor = keyof typeof COLORS;

/** A still picture made of letters that light up near the pointer. */
export class ArtPicture implements Picture {
  private readonly letters: Letters;
  private readonly painters: Record<ArtColor, Painter>;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly art: CellPicture,
    private readonly color: () => ArtColor,
  ) {
    canvas.style.aspectRatio = `${art.cols} / ${art.rows * CELL_RATIO}`;
    this.letters = new Letters(canvas, art.cols, CELL_RATIO);
    const pointer = new Pointer(this.letters);
    const painter = (name: ArtColor) =>
      new Painter(this.letters, pointer, COLORS[name].ink, COLORS[name].paper);
    this.painters = { green: painter('green'), ink: painter('ink'), pale: painter('pale') };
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
    painter.now = ms;
    letters.clear();
    painter.drawPicture(art.cells, art.rows, 0, 0, AMBER);
    letters.show();
    return false;
  }

  drawStill(): void {
    this.draw(1e6);
  }
}
