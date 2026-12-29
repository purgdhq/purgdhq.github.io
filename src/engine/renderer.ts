import { GLYPHS } from './glyphs';

/** Sizes in pixels of the canvas, not of the page. */
export interface Grid {
  width: number;
  height: number;
  cellWidth: number;
  cellHeight: number;
  fontSize: number;
}

/** Letters can stand between two cells: x and y count parts of a cell. */
export const PARTS_OF_CELL = 32;

/** One glyph is eight bytes: x and y (two each), glyph, color, alpha, and the color on a block plus one, or 0 without a block, or OUTLINED. */
export const GLYPH_BYTES = 8;
export const OUTLINED = 255;

export const outlineWidth = (grid: Grid) => Math.max(1, Math.round(grid.cellWidth / 14));

export interface Renderer<Sheet = unknown> {
  /** Goes up when the sheets are lost and have to be made again. */
  generation: number;
  createSheet(grid: Grid, previous?: Sheet): Sheet;
  draw(
    target: CanvasRenderingContext2D,
    grid: Grid,
    sheet: Sheet,
    glyphs: Uint8Array,
    count: number,
  ): void;
}

/** All glyphs side by side, with one row for each color. */
export function drawGlyphSheet(grid: Grid, colors: string[]): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  const width = Math.ceil(grid.cellWidth) + 1;
  const height = Math.ceil(grid.cellHeight) + 1;
  sheet.width = width * GLYPHS.length;
  sheet.height = height * colors.length;
  const context = sheet.getContext('2d')!;
  context.font = `600 ${grid.fontSize}px "JetBrains Mono", monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  colors.forEach((color, row) => {
    context.fillStyle = color;
    [...GLYPHS].forEach((glyph, column) =>
      context.fillText(
        glyph,
        column * width + grid.cellWidth / 2,
        row * height + grid.cellHeight / 2,
      ),
    );
  });
  return sheet;
}
