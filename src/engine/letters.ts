import { canvasRenderer } from './canvas-renderer';
import { BLANK, INK } from './glyphs';
import { GLYPH_BYTES, OUTLINED, PARTS_OF_CELL, type Grid, type Renderer } from './renderer';
import { createWebGLRenderer } from './webgl-renderer';

const renderer: Renderer = createWebGLRenderer() ?? canvasRenderer;

/** A canvas filled with a grid of small letters. */
export class Letters {
  /** Width of a cell in pixels of the page. */
  cell = 1;
  /** How many rows it takes to fill the canvas. */
  rows = 1;
  /** Font size in cells. */
  fontSize = 1.18;
  private readonly context: CanvasRenderingContext2D;
  private grid: Grid | null = null;
  private sheet: unknown;
  private generation = -1;
  private glyphs = new Uint8Array(GLYPH_BYTES * 4096);
  private count = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    public cols: number,
    /** Height of a cell in cell widths. */
    readonly ratio: number,
  ) {
    this.context = canvas.getContext('2d')!;
  }

  get rowHeight(): number {
    return this.cell * this.ratio;
  }

  contains(x: number, y: number): boolean {
    return x >= 0 && x < this.cols && y < this.rows;
  }

  /** Adapts to the size of the canvas on the page. */
  fit(): void {
    const { canvas, cols, ratio } = this;
    if (!canvas.clientWidth) return;
    const scale = Math.min(3, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    this.cell = canvas.clientWidth / cols;
    this.rows = Math.ceil(canvas.clientHeight / this.rowHeight);
    const cellWidth = canvas.width / cols;
    this.grid = {
      width: canvas.width,
      height: canvas.height,
      cellWidth,
      cellHeight: cellWidth * ratio,
      fontSize: cellWidth * this.fontSize,
    };
    this.generation = -1;
  }

  clear(): void {
    this.count = 0;
  }

  letter(x: number, y: number, color: number, alpha: number, glyph: number): void {
    this.add(x, y, glyph, color, alpha, 0);
  }

  /** A letter in a thin frame. */
  box(x: number, y: number, color: number, alpha: number, glyph: number): void {
    this.add(x, y, glyph, color, alpha, OUTLINED);
  }

  /** A filled cell, with a letter in another color on it. */
  block(
    x: number,
    y: number,
    color: number,
    alpha: number,
    glyph = BLANK,
    letterColor = INK,
  ): void {
    this.add(x, y, glyph, color, alpha, letterColor + 1);
  }

  /** Puts everything since `clear` on the page, once the canvas has a size. */
  show(): void {
    const { grid } = this;
    if (!grid) return;
    if (this.generation !== renderer.generation) {
      this.sheet = renderer.createSheet(grid, this.sheet);
      this.generation = renderer.generation;
    }
    renderer.draw(this.context, grid, this.sheet, this.glyphs, this.count);
  }

  private add(
    x: number,
    y: number,
    glyph: number,
    color: number,
    alpha: number,
    onBlock: number,
  ): void {
    const at = this.count++ * GLYPH_BYTES;
    if (at === this.glyphs.length) {
      const larger = new Uint8Array(at * 2);
      larger.set(this.glyphs);
      this.glyphs = larger;
    }
    const { glyphs } = this;
    const left = Math.round(x * PARTS_OF_CELL);
    const top = Math.round(y * PARTS_OF_CELL);
    glyphs[at] = left;
    glyphs[at + 1] = left >> 8;
    glyphs[at + 2] = top;
    glyphs[at + 3] = top >> 8;
    glyphs[at + 4] = glyph;
    glyphs[at + 5] = color;
    glyphs[at + 6] = alpha * 255;
    glyphs[at + 7] = onBlock;
  }
}
