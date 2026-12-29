import { hash } from '../engine/math';

/** One letter of a picture. The text files hold them as a grid of characters. */
export interface Cell {
  x: number;
  y: number;
  /** A number from 0 to 1 that makes it differ from its neighbors. */
  luck: number;
  /** P is the platter of the drive, W its arm, and everything else the body. */
  part: 'platter' | 'arm' | 'body';
  isAmber: boolean;
  /** Brightness from 1 to 9. */
  level: number;
}

/** From this level on a cell is a block, and from `FRAMED_LEVEL` on a letter in a frame. */
export const BLOCK_LEVEL = 8;
export const FRAMED_LEVEL = 7.5;

/** Cells that become blocks, in green or amber. */
const BRIGHT = /[89hi]/;

function parseCell(character: string, x: number, y: number): Cell {
  const isAmber = character >= 'a';
  return {
    x,
    y,
    luck: hash(x, y),
    part: character === 'P' ? 'platter' : character === 'W' ? 'arm' : 'body',
    isAmber,
    level:
      character === 'P' || character === 'W'
        ? 9
        : isAmber
          ? character.charCodeAt(0) - 'a'.charCodeAt(0) + 1
          : Number(character),
  };
}

export interface CellPicture {
  cells: Cell[];
  cols: number;
  rows: number;
}

/** Reads the pictures in a text file, which are apart by an empty line. */
export const parsePictures = (text: string): CellPicture[] =>
  text
    .trimEnd()
    .split('\n\n')
    .map((grid) => {
      const rows = grid.split('\n');
      return { cells: parseCells(grid), cols: rows[0].length, rows: rows.length };
    });

/** Reads a grid of characters: 0 is empty, 1 to 9 is a brightness, and a to i the same in amber. */
export function parseCells(grid: string): Cell[] {
  const rows = grid.trimEnd().split('\n');
  const isBright = (x: number, y: number) => BRIGHT.test(rows[y]?.[x] ?? '');
  return rows.flatMap((row, y) =>
    [...row].flatMap((character, x) => {
      if (character === '0') return [];
      const cell = parseCell(character, x, y);
      const isAtShadow = isBright(x, y) && !(isBright(x + 1, y) && isBright(x, y + 1));
      if (cell.part === 'body' && isAtShadow && cell.luck < 0.7) cell.level = FRAMED_LEVEL;
      return [cell];
    }),
  );
}

/** Cells without the empty space around them. */
export function crop(cells: Cell[]): CellPicture {
  const left = Math.min(...cells.map(({ x }) => x));
  const top = Math.min(...cells.map(({ y }) => y));
  return {
    cells: cells.map((cell) => ({ ...cell, x: cell.x - left, y: cell.y - top })),
    cols: Math.max(...cells.map(({ x }) => x)) - left + 1,
    rows: Math.max(...cells.map(({ y }) => y)) - top + 1,
  };
}
