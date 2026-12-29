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
export const parseCells = (grid: string): Cell[] =>
  grid
    .trimEnd()
    .split('\n')
    .flatMap((row, y) =>
      [...row].flatMap((character, x) => (character === '0' ? [] : [parseCell(character, x, y)])),
    );
