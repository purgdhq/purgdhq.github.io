import type { DrawnObject } from '../../art/objects';
import { Painter } from '../../art/painter';
import { GREEN, INK } from '../../engine/glyphs';
import { Letters } from '../../engine/letters';
import { Pointer } from '../../engine/pointer';
import type { Picture } from '../../engine/stage';
import type { Panels } from './panels';

/** The object in one panel: green on the dark panel, and dark once the panel is open and green. */
export class ObjectPicture implements Picture {
  readonly canvas: HTMLCanvasElement;
  private readonly letters: Letters;
  private readonly pointer: Pointer;
  private readonly closedPainter: Painter;
  private readonly openPainter: Painter;

  constructor(
    private readonly panels: Panels,
    private readonly index: number,
    private readonly object: DrawnObject,
  ) {
    const panel = panels.elements[index];
    this.canvas = panel.querySelector('canvas')!;
    this.canvas.style.setProperty('--cols', String(object.cols));
    this.canvas.style.setProperty('--rows', String(object.rows));
    this.letters = new Letters(this.canvas, object.cols, 1.41);
    this.pointer = new Pointer(this.letters);
    this.closedPainter = new Painter(this.letters, this.pointer, GREEN, INK);
    this.openPainter = new Painter(this.letters, this.pointer, INK, GREEN);
  }

  /** On a phone only the open panel has room for its object. */
  isVisible(): boolean {
    return getComputedStyle(this.canvas).visibility === 'visible';
  }

  fit(): void {
    this.letters.fit();
  }

  draw(ms: number): boolean {
    this.panels.takeTurns(performance.now());
    this.paint(ms);
    return this.pointer.at !== null;
  }

  drawStill(): void {
    this.paint(1e6);
  }

  private paint(ms: number): void {
    const { letters, object } = this;
    const painter = this.panels.isOpen(this.index) ? this.openPainter : this.closedPainter;
    painter.now = ms;
    letters.clear();
    painter.drawPicture(object.cells, object.rows, 0, 0, painter.ink);
    letters.show();
  }
}
