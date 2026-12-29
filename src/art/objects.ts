import { type Cell, parseCells } from './cells';
import grids from './objects.txt?raw';

export interface DrawnObject {
  cells: Cell[];
  cols: number;
  rows: number;
}

/** A framed picture, a key, an hourglass and a plug. */
export const OBJECTS: DrawnObject[] = grids
  .trimEnd()
  .split('\n\n')
  .map((grid) => {
    const rows = grid.split('\n');
    return { cells: parseCells(grid), cols: rows[0].length, rows: rows.length };
  });
