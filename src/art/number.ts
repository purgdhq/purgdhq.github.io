import { type CellPicture, parsePictures } from './cells';

const FONT = '600 200px "Schibsted Grotesk"';
const COLS = 60;
/** Height of a cell in cell widths. */
export const CELL_RATIO = 1.4;

/** A version number in the font of the page, with a shadow at the bottom right. */
export async function numberPicture(text: string): Promise<CellPicture> {
  await document.fonts.load(FONT);
  const context = document.createElement('canvas').getContext('2d')!;
  context.font = FONT;
  const size = context.measureText(text);
  const cell = (size.actualBoundingBoxLeft + size.actualBoundingBoxRight) / COLS;
  const rows = Math.round(size.actualBoundingBoxAscent / (cell * CELL_RATIO));

  // One pixel for each cell. Its opacity is how much of the cell the number covers.
  context.canvas.width = COLS;
  context.canvas.height = rows;
  context.scale(1 / cell, 1 / (cell * CELL_RATIO));
  context.font = FONT;
  context.fillText(text, size.actualBoundingBoxLeft, size.actualBoundingBoxAscent);
  const { data } = context.getImageData(0, 0, COLS, rows);
  const isFilled = (x: number, y: number) =>
    x >= 0 && x < COLS && y >= 0 && y < rows && data[(y * COLS + x) * 4 + 3] > 127;
  const isShaded = (x: number, y: number) =>
    isFilled(x - 1, y - 1) || isFilled(x - 2, y - 1) || isFilled(x - 2, y - 2);

  const row = (y: number) =>
    Array.from({ length: COLS + 2 }, (_, x) =>
      isFilled(x, y) ? '9' : isShaded(x, y) ? '3' : '0',
    ).join('');
  return parsePictures(Array.from({ length: rows + 2 }, (_, y) => row(y)).join('\n'))[0];
}
